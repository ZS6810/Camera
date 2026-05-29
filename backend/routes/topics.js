const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 获取热门或搜索话题
router.get('/', async (req, res) => {
  try {
    const { keyword, limit = 10 } = req.query;
    let query = 'SELECT * FROM Topics';
    let params = [];
    
    if (keyword) {
      query += ' WHERE name LIKE ?';
      params.push(`%${keyword}%`);
    }
    
    query += ' ORDER BY use_count DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const [topics] = await db.query(query, params);
    res.json({ success: true, data: topics });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取话题失败' });
  }
});

module.exports = router;