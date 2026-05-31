const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 获取我的帖子列表
router.get('/my', async (req, res) => {
  try {
    const { user_id, page = 1, limit = 10 } = req.query;
    if (!user_id) return res.status(400).json({ success: false, message: '参数缺失' });
    
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT p.id, p.title, p.content, p.view_count, p.like_count, p.created_at, p.post_type, p.status, p.reject_reason, p.is_official,
             (SELECT media_url FROM PostMedia pm WHERE pm.post_id = p.id ORDER BY sort_order ASC LIMIT 1) as cover_image
      FROM Posts p
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC LIMIT ? OFFSET ?
    `;
    const [posts] = await db.query(query, [user_id, parseInt(limit), parseInt(offset)]);
    res.json({ success: true, data: posts });
  } catch (error) {
    console.error('获取我的帖子列表错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取帖子列表 (社区Feed流)
router.get('/', async (req, res) => {
  try {
    const { keyword, post_type = 'normal', page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT p.id, p.title, p.content, p.view_count, p.like_count, p.created_at, p.post_type, p.location_name, p.is_official,
             u.nickname as author_name, u.avatar as author_avatar, u.user_tier,
             (SELECT media_url FROM PostMedia pm WHERE pm.post_id = p.id ORDER BY sort_order ASC LIMIT 1) as cover_image
      FROM Posts p
      JOIN Users u ON p.user_id = u.id
      WHERE p.status = 'published' AND p.post_type = ?
    `;
    const queryParams = [post_type];

    if (keyword) {
      query += ' AND (p.title LIKE ? OR p.content LIKE ? OR p.location_name LIKE ?)';
      queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(parseInt(limit), parseInt(offset));

    const [posts] = await db.query(query, queryParams);
    res.json({ success: true, data: posts });
  } catch (error) {
    console.error('获取帖子列表错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取帖子详情
router.get('/:id', async (req, res) => {
  try {
    const postId = req.params.id;
    // 增加浏览量
    await db.query("UPDATE Posts SET view_count = view_count + 1 WHERE id = ?", [postId]);

    const [posts] = await db.query(`
      SELECT p.*, u.nickname as author_name, u.avatar as author_avatar, u.user_tier
      FROM Posts p
      JOIN Users u ON p.user_id = u.id
      WHERE p.id = ? AND p.status = 'published'
    `, [postId]);

    if (posts.length === 0) {
      return res.status(404).json({ success: false, message: '帖子不存在或未发布' });
    }
    const post = posts[0];

    // 获取媒体资源
    const [media] = await db.query('SELECT * FROM PostMedia WHERE post_id = ? ORDER BY sort_order ASC', [postId]);
    post.media = media;

    // 获取话题
    const [topics] = await db.query(`
      SELECT t.id, t.name 
      FROM PostTopics pt 
      JOIN Topics t ON pt.topic_id = t.id 
      WHERE pt.post_id = ?
    `, [postId]);
    post.topics = topics;

    // 补充旅游路线数据
    if (post.post_type === 'travel') {
      const [routes] = await db.query('SELECT * FROM TravelRoutes WHERE post_id = ? ORDER BY day_number ASC, sort_order ASC', [postId]);
      post.routes = routes;
    }

    // 补充设备标签数据
    if (post.post_type === 'photography') {
      const [equipmentTags] = await db.query(`
        SELECT e.id, e.name, e.image_url, e.daily_price 
        FROM PostEquipmentTags pet
        JOIN Equipments e ON pet.equipment_id = e.id
        WHERE pet.post_id = ?
      `, [postId]);
      post.equipment_tags = equipmentTags;
    }

    res.json({ success: true, data: post });
  } catch (error) {
    console.error('获取帖子详情错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 保存草稿
router.post('/draft', async (req, res) => {
  try {
    const { user_id, draft_data } = req.body;
    if (!user_id || !draft_data) return res.status(400).json({ success: false, message: '参数缺失' });

    const [existing] = await db.query('SELECT id FROM PostDrafts WHERE user_id = ?', [user_id]);
    if (existing.length > 0) {
      await db.query('UPDATE PostDrafts SET draft_data = ? WHERE user_id = ?', [JSON.stringify(draft_data), user_id]);
    } else {
      await db.query('INSERT INTO PostDrafts (user_id, draft_data) VALUES (?, ?)', [user_id, JSON.stringify(draft_data)]);
    }
    res.json({ success: true, message: '草稿已保存' });
  } catch (error) {
    console.error('保存草稿错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取草稿
router.get('/draft/:userId', async (req, res) => {
  try {
    const [drafts] = await db.query('SELECT draft_data FROM PostDrafts WHERE user_id = ?', [req.params.userId]);
    if (drafts.length > 0) {
      res.json({ success: true, data: drafts[0].draft_data });
    } else {
      res.json({ success: true, data: null });
    }
  } catch (error) {
    console.error('获取草稿错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 发布帖子
router.post('/', async (req, res) => {
  // 注意：实际项目中应当使用事务 (Transaction) 处理
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const { user_id, post_type = 'normal', title, content, location_name, location_lon, location_lat, media, topics, routes, equipment_tags } = req.body;

    if (!user_id || !title || !content) {
      throw new Error('缺少必要参数');
    }

    // 检查发帖权限 (根据用户等级)
    const [users] = await connection.query('SELECT user_tier, role FROM Users WHERE id = ?', [user_id]);
    if (users.length === 0) throw new Error('用户不存在');
    const user = users[0];
    
    // 可以加入敏感词过滤等逻辑...
    let initialStatus = user.role === 'admin' ? 'published' : 'pending_review';
    const isOfficial = user.user_tier === 'official' || user.role === 'admin' ? 1 : 0;

    const [postRes] = await connection.query(
      `INSERT INTO Posts (user_id, post_type, title, content, location_name, location_lon, location_lat, status, is_official) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [user_id, post_type, title, content, location_name || null, location_lon || null, location_lat || null, initialStatus, isOfficial]
    );
    const postId = postRes.insertId;

    // 插入媒体
    if (media && media.length > 0) {
      const mediaValues = media.map((m, index) => [postId, m.url, m.type || 'image', index]);
      await connection.query('INSERT INTO PostMedia (post_id, media_url, media_type, sort_order) VALUES ?', [mediaValues]);
    }

    // 插入话题
    if (topics && topics.length > 0) {
      for (const topicName of topics) {
        let topicId;
        // 查找或创建话题
        const [existingTopic] = await connection.query('SELECT id FROM Topics WHERE name = ?', [topicName]);
        if (existingTopic.length > 0) {
          topicId = existingTopic[0].id;
          await connection.query('UPDATE Topics SET use_count = use_count + 1 WHERE id = ?', [topicId]);
        } else {
          const [newTopic] = await connection.query('INSERT INTO Topics (name, use_count) VALUES (?, 1)', [topicName]);
          topicId = newTopic.insertId;
        }
        await connection.query('INSERT IGNORE INTO PostTopics (post_id, topic_id) VALUES (?, ?)', [postId, topicId]);
      }
    }

    // 插入旅游路线
    if (post_type === 'travel' && routes && routes.length > 0) {
      const routeValues = routes.map((r, index) => [postId, r.day_number, r.location_name, r.longitude || null, r.latitude || null, r.description || '', r.image_url || null, index]);
      await connection.query('INSERT INTO TravelRoutes (post_id, day_number, location_name, longitude, latitude, description, image_url, sort_order) VALUES ?', [routeValues]);
    }

    // 插入设备标签
    if (post_type === 'photography' && equipment_tags && equipment_tags.length > 0) {
      const tagValues = equipment_tags.map(eid => [postId, eid]);
      await connection.query('INSERT IGNORE INTO PostEquipmentTags (post_id, equipment_id) VALUES ?', [tagValues]);
    }

    // 删除草稿
    await connection.query('DELETE FROM PostDrafts WHERE user_id = ?', [user_id]);

    await connection.commit();
    res.json({ success: true, message: initialStatus === 'published' ? '发布成功' : '发布成功，等待管理员审核', data: { post_id: postId, status: initialStatus } });
  } catch (error) {
    await connection.rollback();
    console.error('发布帖子错误:', error);
    res.status(500).json({ success: false, message: error.message || '服务器错误' });
  } finally {
    connection.release();
  }
});

// 点赞/取消点赞
router.post('/:id/like', async (req, res) => {
  try {
    const postId = req.params.id;
    const { user_id } = req.body;
    
    const [existing] = await db.query('SELECT id FROM UserInteractions WHERE user_id = ? AND target_id = ? AND interaction_type = "like"', [user_id, postId]);
    
    if (existing.length > 0) {
      await db.query('DELETE FROM UserInteractions WHERE id = ?', [existing[0].id]);
      await db.query('UPDATE Posts SET like_count = like_count - 1 WHERE id = ?', [postId]);
      res.json({ success: true, data: { action: 'unliked' } });
    } else {
      await db.query('INSERT INTO UserInteractions (user_id, target_id, interaction_type) VALUES (?, ?, "like")', [user_id, postId]);
      await db.query('UPDATE Posts SET like_count = like_count + 1 WHERE id = ?', [postId]);
      res.json({ success: true, data: { action: 'liked' } });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

module.exports = router;