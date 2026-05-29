const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 获取发货物流信息
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const [shipments] = await db.query('SELECT * FROM Shipments WHERE order_id = ? ORDER BY created_at DESC', [orderId]);
    
    if (shipments.length === 0) {
      return res.json({ success: true, data: null });
    }

    const shipment = shipments[0];
    const [tracks] = await db.query('SELECT * FROM ShipmentTracks WHERE shipment_id = ? ORDER BY track_time DESC', [shipment.id]);
    shipment.tracks = tracks;

    res.json({ success: true, data: shipment });
  } catch (error) {
    console.error('获取物流信息失败:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 后台：发货录入物流
router.post('/send', async (req, res) => {
  try {
    const { order_id, company_code, tracking_no } = req.body;
    if (!order_id || !company_code || !tracking_no) {
      return res.status(400).json({ success: false, message: '缺少参数' });
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // 检查订单状态
      const [orders] = await connection.query('SELECT status FROM Orders WHERE id = ? FOR UPDATE', [order_id]);
      if (orders.length === 0) throw new Error('订单不存在');
      if (orders[0].status !== 'paid') throw new Error('订单状态不支持发货');

      // 更新订单状态
      await connection.query('UPDATE Orders SET status = "shipping" WHERE id = ?', [order_id]);

      // 插入物流记录
      const [shipRes] = await connection.query(`
        INSERT INTO Shipments (order_id, type, company_code, tracking_no, status, ship_time)
        VALUES (?, 'send', ?, ?, 'shipped', NOW())
      `, [order_id, company_code, tracking_no]);

      // 插入第一条轨迹
      await connection.query(`
        INSERT INTO ShipmentTracks (shipment_id, track_time, description)
        VALUES (?, NOW(), '包裹已揽收，准备发往目的地')
      `, [shipRes.insertId]);

      await connection.commit();
      res.json({ success: true, message: '发货成功' });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('发货失败:', error);
    res.status(500).json({ success: false, message: error.message || '服务器错误' });
  }
});

module.exports = router;