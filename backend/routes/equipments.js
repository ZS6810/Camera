const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/equipments
// 获取设备列表 (支持分类和搜索)
router.get('/', async (req, res) => {
  try {
    const { category, keyword } = req.query;
    let query = 'SELECT id, name, category, daily_price, deposit, total_stock, available_stock as stock, image_url FROM Equipments WHERE status = 1';
    const queryParams = [];

    if (category) {
      query += ' AND category = ?';
      queryParams.push(category);
    }

    if (keyword) {
      query += ' AND name LIKE ?';
      queryParams.push(`%${keyword}%`);
    }

    query += ' ORDER BY created_at DESC';

    const [equipments] = await db.query(query, queryParams);
    res.json({ success: true, data: equipments });
  } catch (error) {
    console.error('获取设备列表错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// GET /api/equipments/hot
// 获取热门推荐设备 (这里简单取前3个)
router.get('/hot', async (req, res) => {
  try {
    const [equipments] = await db.query('SELECT id, name, category, daily_price, deposit, total_stock, available_stock as stock, image_url FROM Equipments WHERE status = 1 ORDER BY view_count DESC, RAND() LIMIT 3');
    res.json({ success: true, data: equipments });
  } catch (error) {
    console.error('获取热门设备错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// POST /api/equipments
// 后台：上架新设备
router.post('/', async (req, res) => {
  try {
    const { name, category, daily_price, deposit, stock, description, image_url } = req.body;
    
    if (!name || !category || !daily_price || !deposit || stock === undefined) {
      return res.status(400).json({ success: false, message: '缺少必填字段' });
    }

    const defaultImg = 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80';
    
    const [result] = await db.query(
      'INSERT INTO Equipments (name, category, daily_price, deposit, total_stock, available_stock, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, category, daily_price, deposit, stock, stock, description || '', image_url || defaultImg]
    );

    res.json({
      success: true,
      message: '设备上架成功',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('上架设备错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// GET /api/equipments/:id
// 获取设备详情
router.get('/:id', async (req, res) => {
  try {
    // 更新浏览量
    await db.query('UPDATE Equipments SET view_count = view_count + 1 WHERE id = ?', [req.params.id]);
    
    const [equipments] = await db.query('SELECT *, available_stock as stock FROM Equipments WHERE id = ?', [req.params.id]);
    if (equipments.length === 0) {
      return res.status(404).json({ success: false, message: '设备不存在' });
    }
    res.json({ success: true, data: equipments[0] });
  } catch (error) {
    console.error('获取设备详情错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
