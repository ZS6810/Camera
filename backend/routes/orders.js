const express = require('express');
const router = express.Router();
const db = require('../config/db');

// POST /api/orders
// 创建租赁订单
router.post('/', async (req, res) => {
  try {
    const { user_id, equipment_id, start_date, end_date, user_coupon_id, receiver_name, receiver_phone, receiver_address } = req.body;

    if (!user_id || !equipment_id || !start_date || !end_date || !receiver_name || !receiver_phone || !receiver_address) {
      return res.status(400).json({ success: false, message: '缺少必要参数（含收货信息）' });
    }

    // 计算天数
    const start = new Date(start_date);
    const end = new Date(end_date);
    const diffTime = Math.abs(end - start);
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // 至少1天

    if (days <= 0) {
      return res.status(400).json({ success: false, message: '日期选择错误' });
    }

    // 获取设备信息计算租金
    const [equipments] = await db.query('SELECT daily_price, deposit, category, available_stock as stock FROM Equipments WHERE id = ? AND status = 1', [equipment_id]);
    const equipment = equipments[0];

    if (!equipment) {
      return res.status(404).json({ success: false, message: '设备不存在或已下架' });
    }

    if (equipment.stock <= 0) {
      return res.status(400).json({ success: false, message: '设备库存不足' });
    }

    const total_rent = parseFloat(equipment.daily_price) * days;
    const deposit = parseFloat(equipment.deposit);
    
    // 处理优惠券逻辑
    let discount_amount = 0.00;
    if (user_coupon_id) {
      const [coupons] = await db.query(`
        SELECT uc.id, ct.type, ct.face_value, ct.min_amount, ct.applicable_category, ct.applicable_equipment_id
        FROM UserCoupons uc
        JOIN CouponTemplates ct ON uc.template_id = ct.id
        WHERE uc.id = ? AND uc.user_id = ? AND uc.status = 'unused' AND ct.end_time >= NOW()
      `, [user_coupon_id, user_id]);
      
      if (coupons.length === 0) {
        return res.status(400).json({ success: false, message: '无效或不可用的优惠券' });
      }
      
      const coupon = coupons[0];
      if (total_rent >= coupon.min_amount) {
        let isValid = true;
        if (coupon.applicable_category !== 'all' && coupon.applicable_category !== equipment.category) isValid = false;
        if (coupon.applicable_equipment_id && coupon.applicable_equipment_id !== equipment_id) isValid = false;
        
        if (isValid) {
          if (coupon.type === 'full_reduction') {
            discount_amount = parseFloat(coupon.face_value);
          } else if (coupon.type === 'discount') {
            discount_amount = total_rent * (1 - parseFloat(coupon.face_value) / 100);
          }
          // 优惠不能超过总租金
          if (discount_amount > total_rent) discount_amount = total_rent;
        } else {
           return res.status(400).json({ success: false, message: '该优惠券不适用于此设备' });
        }
      } else {
        return res.status(400).json({ success: false, message: '未达到优惠券使用门槛' });
      }
    }

    const total_amount = total_rent + deposit - discount_amount;
    
    // 生成业务订单号
    const order_no = `R${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      
      // 创建订单
      const [result] = await connection.query(
        `INSERT INTO Orders 
          (order_no, user_id, equipment_id, start_date, end_date, rent_days, 
           snapshot_daily_price, snapshot_deposit, total_rent, discount_amount, total_amount, user_coupon_id, status,
           receiver_name, receiver_phone, receiver_address) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [order_no, user_id, equipment_id, start_date, end_date, days, 
         equipment.daily_price, equipment.deposit, total_rent, discount_amount, total_amount, user_coupon_id || null, 'unpaid',
         receiver_name, receiver_phone, receiver_address]
      );
      
      const order_id = result.insertId;

      // 锁定优惠券
      if (user_coupon_id) {
        await connection.query('UPDATE UserCoupons SET status = "used", use_time = NOW(), order_id = ? WHERE id = ?', [order_id, user_coupon_id]);
      }

      await connection.commit();

      res.json({
        success: true,
        message: '订单创建成功',
        data: {
          order_id: order_id,
          order_no,
          total_rent,
          discount_amount,
          deposit,
          total_amount
        }
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('创建订单错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// POST /api/orders/pay
// 模拟支付 (修改订单状态为 paid，记录支付流水)
router.post('/pay', async (req, res) => {
  try {
    const { order_id, user_id, payment_method = 'alipay' } = req.body;

    if (!order_id) {
      return res.status(400).json({ success: false, message: '缺少 order_id' });
    }

    // 验证订单是否存在及状态
    const [orders] = await db.query('SELECT * FROM Orders WHERE id = ? AND user_id = ?', [order_id, user_id]);
    const order = orders[0];

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    if (order.status !== 'unpaid' && order.status !== 'pending') {
      return res.status(400).json({ success: false, message: '订单状态不是待支付' });
    }

    const mockTradeNo = `PAY_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 更新订单状态
      await connection.query('UPDATE Orders SET status = ?, pay_trade_no = ?, pay_time = NOW() WHERE id = ?', ['paid', mockTradeNo, order_id]);

      // 创建支付流水
      await connection.query(`
        INSERT INTO PaymentRecords (order_id, payment_method, amount, status, trade_no, callback_time) 
        VALUES (?, ?, ?, 'success', ?, NOW())
      `, [order_id, payment_method, order.total_amount, mockTradeNo]);

      // 扣减可用库存
      await connection.query('UPDATE Equipments SET available_stock = available_stock - 1 WHERE id = ? AND available_stock > 0', [order.equipment_id]);

      await connection.commit();

      res.json({
        success: true,
        message: '支付成功 (Mock)',
        data: {
          order_id,
          trade_no: mockTradeNo,
          status: 'paid'
        }
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('支付错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// GET /api/orders/user/:userId
// 获取用户的订单列表 (支持按状态过滤)
router.get('/user/:userId', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT o.id, o.order_no, o.start_date, o.end_date, o.total_rent, o.snapshot_deposit as deposit, o.status, o.total_amount,
             e.name as equipment_name, e.image_url as equipment_image
      FROM Orders o
      JOIN Equipments e ON o.equipment_id = e.id
      WHERE o.user_id = ?
    `;
    const queryParams = [req.params.userId];

    if (status && status !== 'all') {
      // 兼容前端传的 pending，数据库存的是 unpaid
      const queryStatus = status === 'pending' ? 'unpaid' : status;
      query += ' AND o.status = ?';
      queryParams.push(queryStatus);
    }

    query += ' ORDER BY o.created_at DESC';

    const [orders] = await db.query(query, queryParams);
    
    // 转换状态给前端显示
    const formattedOrders = orders.map(o => ({
      ...o,
      status: o.status === 'unpaid' ? 'pending' : o.status
    }));
    
    res.json({ success: true, data: formattedOrders });
  } catch (error) {
    console.error('获取订单列表错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
