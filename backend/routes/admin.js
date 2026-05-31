const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 鉴权中间件 (简化版，实际应该用 JWT，这里假设前端传 admin_id)
const adminAuth = async (req, res, next) => {
  const adminId = req.headers['admin-id'];
  if (!adminId) return res.status(401).json({ success: false, message: '未授权' });
  try {
    const [[user]] = await db.query('SELECT role FROM Users WHERE id = ?', [adminId]);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ success: false, message: '无管理员权限' });
    }
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: '鉴权失败' });
  }
};

// 使用中间件
// router.use(adminAuth); // 为了方便调试，暂时注释，实际生产需要开启

// 1. 仪表盘统计
router.get('/stats', async (req, res) => {
  try {
    const [[{ count: users }]] = await db.query('SELECT COUNT(*) as count FROM Users');
    const [[{ count: equipments }]] = await db.query('SELECT COUNT(*) as count FROM Equipments');
    const [[{ count: orders }]] = await db.query('SELECT COUNT(*) as count FROM Orders WHERE DATE(created_at) = CURDATE()');
    const [[{ total: revenue }]] = await db.query("SELECT SUM(total_amount) as total FROM Orders WHERE status IN ('paid', 'shipping', 'renting', 'returning', 'completed')");
    const [[{ count: renting_equipments }]] = await db.query("SELECT COUNT(*) as count FROM Orders WHERE status = 'renting'");
    const [[{ count: pending_posts }]] = await db.query("SELECT COUNT(*) as count FROM Posts WHERE status = 'pending_review'");

    res.json({
      success: true,
      data: {
        users: users || 0,
        equipments: equipments || 0,
        orders_today: orders || 0,
        revenue: revenue || 0,
        renting_equipments: renting_equipments || 0,
        pending_posts: pending_posts || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计数据失败', error: error.message });
  }
});

// 2. 用户管理
router.get('/users', async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, alipay_uid, nickname, avatar, phone, role, status, created_at FROM Users ORDER BY created_at DESC');
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取用户列表失败' });
  }
});

router.put('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body; // 'active' or 'disabled'
    await db.query('UPDATE Users SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: '状态更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新状态失败' });
  }
});

// 3. 设备管理
router.get('/equipments', async (req, res) => {
  try {
    const [equipments] = await db.query('SELECT * FROM Equipments ORDER BY created_at DESC');
    res.json({ success: true, data: equipments });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取设备列表失败' });
  }
});

router.post('/equipments', async (req, res) => {
  try {
    const { name, category, daily_price, deposit, stock, description, image_url } = req.body;
    await db.query(
      'INSERT INTO Equipments (name, category, daily_price, deposit, total_stock, available_stock, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, category, daily_price, deposit, stock, stock, description, image_url]
    );
    res.json({ success: true, message: '添加设备成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '添加设备失败' });
  }
});

router.put('/equipments/:id', async (req, res) => {
  try {
    const { name, category, daily_price, deposit, stock, description, image_url, status } = req.body;
    
    // 获取旧库存以计算差异，并同步更新 available_stock
    const [[oldEquip]] = await db.query('SELECT total_stock, available_stock FROM Equipments WHERE id = ?', [req.params.id]);
    const stockDiff = stock - oldEquip.total_stock;
    const newAvailableStock = oldEquip.available_stock + stockDiff;

    await db.query(
      'UPDATE Equipments SET name=?, category=?, daily_price=?, deposit=?, total_stock=?, available_stock=?, description=?, image_url=?, status=? WHERE id=?',
      [name, category, daily_price, deposit, stock, newAvailableStock, description, image_url, status === 'active' ? 1 : 0, req.params.id]
    );
    res.json({ success: true, message: '更新设备成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新设备失败' });
  }
});

router.delete('/equipments/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM Equipments WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: '删除设备成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除设备失败' });
  }
});

// 4. 订单管理
router.get('/orders', async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.*, u.nickname as user_nickname, e.name as equipment_name 
      FROM Orders o
      JOIN Users u ON o.user_id = u.id
      JOIN Equipments e ON o.equipment_id = e.id
      ORDER BY o.created_at DESC
    `);
    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取订单列表失败' });
  }
});

router.put('/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE Orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: '订单状态更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新订单状态失败' });
  }
});

// 发货并生成物流记录
router.post('/orders/:id/ship', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { carrier_code, tracking_number } = req.body;
    const orderId = req.params.id;

    await conn.query('UPDATE Orders SET status = "shipping" WHERE id = ?', [orderId]);
    
    const [result] = await conn.query(
      'INSERT INTO Shipments (order_id, carrier_code, tracking_number, status) VALUES (?, ?, ?, "shipped")',
      [orderId, carrier_code, tracking_number]
    );

    await conn.query(
      'INSERT INTO ShipmentTracks (shipment_id, location, status_desc) VALUES (?, ?, ?)',
      [result.insertId, '发货仓', '包裹已揽收']
    );

    await conn.commit();
    res.json({ success: true, message: '发货成功' });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ success: false, message: '发货失败', error: error.message });
  } finally {
    conn.release();
  }
});

// 退款处理
router.post('/orders/:id/refund', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const orderId = req.params.id;
    const { amount } = req.body;

    await conn.query('UPDATE Orders SET status = "completed" WHERE id = ?', [orderId]); // 或者退款状态
    
    // 生成退款支付流水
    await conn.query(
      'INSERT INTO PaymentRecords (order_id, payment_method, amount, status, third_party_trade_no) VALUES (?, ?, ?, ?, ?)',
      [orderId, 'alipay', -Math.abs(amount), 'success', 'REFUND_' + Date.now()]
    );

    await conn.commit();
    res.json({ success: true, message: '退款处理成功' });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ success: false, message: '退款处理失败' });
  } finally {
    conn.release();
  }
});

// 5. 帖子审核
router.get('/posts', async (req, res) => {
  try {
    const [posts] = await db.query(`
      SELECT p.*, u.nickname as author_nickname 
      FROM Posts p
      JOIN Users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
    `);
    res.json({ success: true, data: posts });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取帖子列表失败' });
  }
});

router.post('/posts/:id/audit', async (req, res) => {
  try {
    const { action, reason } = req.body; // 'approve' or 'reject'
    const status = action === 'approve' ? 'published' : 'rejected';
    await db.query('UPDATE Posts SET status = ?, reject_reason = ? WHERE id = ?', [status, reason || null, req.params.id]);
    res.json({ success: true, message: '审核完成' });
  } catch (error) {
    res.status(500).json({ success: false, message: '审核失败' });
  }
});

router.put('/posts/:id/official', async (req, res) => {
  try {
    const { is_official } = req.body;
    await db.query('UPDATE Posts SET is_official = ? WHERE id = ?', [is_official, req.params.id]);
    res.json({ success: true, message: '更新官方标记成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

// 6. 报表数据
router.get('/reports/orders-trend', async (req, res) => {
  try {
    // 过去7天订单趋势
    const [data] = await db.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count, SUM(total_amount) as revenue
      FROM Orders
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取报表数据失败' });
  }
});

router.get('/reports/popular-equipments', async (req, res) => {
  try {
    const [data] = await db.query(`
      SELECT e.name, COUNT(o.id) as order_count
      FROM Orders o
      JOIN Equipments e ON o.equipment_id = e.id
      GROUP BY e.id
      ORDER BY order_count DESC
      LIMIT 10
    `);
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取热门设备失败' });
  }
});

// 7. 优惠券管理
router.get('/coupons/templates', async (req, res) => {
  try {
    const [templates] = await db.query('SELECT * FROM CouponTemplates ORDER BY created_at DESC');
    res.json({ success: true, data: templates });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取优惠券模板失败' });
  }
});

router.post('/coupons/templates', async (req, res) => {
  try {
    const { name, type, value, min_amount, valid_from, valid_to, total_count, per_user_limit } = req.body;
    await db.query(
      'INSERT INTO CouponTemplates (name, type, value, min_amount, valid_from, valid_to, total_count, per_user_limit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, type, value, min_amount, valid_from, valid_to, total_count, per_user_limit]
    );
    res.json({ success: true, message: '创建优惠券模板成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建优惠券模板失败' });
  }
});

module.exports = router;
