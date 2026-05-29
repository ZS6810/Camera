const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 获取可用优惠券模板 (领券中心)
router.get('/templates', async (req, res) => {
  try {
    const { category, equipment_id } = req.query;
    let query = `
      SELECT * FROM CouponTemplates 
      WHERE start_time <= NOW() AND end_time >= NOW() 
      AND issued_count < total_count
    `;
    const params = [];

    if (category) {
      query += ` AND (applicable_category = 'all' OR applicable_category = ?)`;
      params.push(category);
    }
    if (equipment_id) {
      query += ` AND (applicable_equipment_id IS NULL OR applicable_equipment_id = ?)`;
      params.push(equipment_id);
    }

    query += ' ORDER BY face_value DESC';

    const [templates] = await db.query(query, params);
    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('获取优惠券模板失败:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 用户领券
router.post('/claim', async (req, res) => {
  try {
    const { user_id, template_id } = req.body;
    if (!user_id || !template_id) {
      return res.status(400).json({ success: false, message: '参数缺失' });
    }

    // 检查模板是否有效
    const [templates] = await db.query('SELECT * FROM CouponTemplates WHERE id = ? FOR UPDATE', [template_id]);
    if (templates.length === 0) return res.status(404).json({ success: false, message: '优惠券不存在' });
    
    const template = templates[0];
    if (new Date() > new Date(template.end_time)) {
      return res.status(400).json({ success: false, message: '优惠券已过期' });
    }
    if (template.issued_count >= template.total_count) {
      return res.status(400).json({ success: false, message: '优惠券已领完' });
    }

    // 检查用户限领
    const [userCoupons] = await db.query('SELECT COUNT(*) as count FROM UserCoupons WHERE user_id = ? AND template_id = ?', [user_id, template_id]);
    if (userCoupons[0].count >= template.limit_per_user) {
      return res.status(400).json({ success: false, message: '已达到领取上限' });
    }

    // 发放优惠券 (事务)
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query('INSERT INTO UserCoupons (user_id, template_id) VALUES (?, ?)', [user_id, template_id]);
      await connection.query('UPDATE CouponTemplates SET issued_count = issued_count + 1 WHERE id = ?', [template_id]);
      await connection.commit();
      res.json({ success: true, message: '领取成功' });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('领取优惠券失败:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取用户可用优惠券 (我的优惠券/下单选择)
router.get('/my', async (req, res) => {
  try {
    const { user_id, amount, category, equipment_id } = req.query;
    if (!user_id) return res.status(400).json({ success: false, message: '缺少 user_id' });

    let query = `
      SELECT uc.id as user_coupon_id, uc.status, uc.receive_time, uc.use_time,
             ct.name, ct.type, ct.face_value, ct.min_amount, ct.start_time, ct.end_time,
             ct.applicable_category, ct.applicable_equipment_id
      FROM UserCoupons uc
      JOIN CouponTemplates ct ON uc.template_id = ct.id
      WHERE uc.user_id = ? AND uc.status = 'unused' AND ct.end_time >= NOW()
    `;
    const params = [user_id];

    if (amount) {
      query += ` AND ct.min_amount <= ?`;
      params.push(amount);
    }
    if (category) {
      query += ` AND (ct.applicable_category = 'all' OR ct.applicable_category = ?)`;
      params.push(category);
    }
    if (equipment_id) {
      query += ` AND (ct.applicable_equipment_id IS NULL OR ct.applicable_equipment_id = ?)`;
      params.push(equipment_id);
    }

    query += ' ORDER BY ct.face_value DESC, uc.receive_time DESC';

    const [coupons] = await db.query(query, params);
    res.json({ success: true, data: coupons });
  } catch (error) {
    console.error('获取我的优惠券失败:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;