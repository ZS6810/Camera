const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const db = require('../config/db');

const normalizeRole = (role) => (role === 'admin' ? 'admin' : 'user');
const getRedirectPathByRole = (role) =>
  role === 'admin' ? '/pages/admin/dashboard' : '/pages/index/index';

const AUTH_SALT = process.env.AUTH_SALT || 'camera_rental_auth_salt';
const hashPassword = (password) =>
  crypto.createHash('sha256').update(`${password}:${AUTH_SALT}`).digest('hex');

// 兼容老库：确保用户认证相关字段存在
const ensureUserAuthColumns = async () => {
  const sqls = [
    `ALTER TABLE Users
      ADD COLUMN role ENUM('user', 'admin') NOT NULL DEFAULT 'user' COMMENT '账号类型: 普通用户/平台管理员'`,
    `ALTER TABLE Users
      ADD COLUMN account VARCHAR(50) NULL COMMENT '登录账号'`,
    `ALTER TABLE Users
      ADD COLUMN password VARCHAR(255) NULL COMMENT '密码哈希'`,
    'ALTER TABLE Users ADD UNIQUE KEY uniq_users_account (account)'
  ];

  for (const sql of sqls) {
    try {
      await db.query(sql);
    } catch (error) {
      const ignoreCodes = ['ER_DUP_FIELDNAME', 'ER_DUP_KEYNAME', 'ER_MULTIPLE_PRI_KEY'];
      if (!error || !ignoreCodes.includes(error.code)) {
        throw error;
      }
    }
  }
};

// POST /api/auth/register
// 账号注册（支持用户）
router.post('/register', async (req, res) => {
  try {
    await ensureUserAuthColumns();
    const { account, password, nickname, avatar, role } = req.body;
    
    // 自营平台：公开注册仅允许普通用户注册，禁止伪造 role 注册 admin
    const normalizedRole = 'user';

    if (!account || !password) {
      return res.status(400).json({ success: false, message: '请输入账号和密码' });
    }
    if (String(account).length < 4) {
      return res.status(400).json({ success: false, message: '账号至少 4 位' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: '密码至少 6 位' });
    }

    const [exists] = await db.query('SELECT id FROM Users WHERE account = ?', [account]);
    if (exists.length > 0) {
      return res.status(400).json({ success: false, message: '账号已存在，请直接登录' });
    }

    const passwordHash = hashPassword(password);
    const alipayUid = `local_${account}`;

    const [result] = await db.query(
      'INSERT INTO Users (alipay_uid, account, password, nickname, avatar, role) VALUES (?, ?, ?, ?, ?, ?)',
      [alipayUid, account, passwordHash, nickname || account, avatar || '', normalizedRole]
    );

    const [newUsers] = await db.query(
      'SELECT id, alipay_uid, account, nickname, avatar, phone, role, created_at FROM Users WHERE id = ?',
      [result.insertId]
    );
    const user = newUsers[0];

    return res.json({
      success: true,
      message: '注册成功',
      data: {
        token: `mock_token_${user.id}`,
        redirect_path: getRedirectPathByRole(user.role),
        user
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    return res.status(500).json({ success: false, message: '服务器内部错误' });
  }
});

// POST /api/auth/login
// 账号密码登录
router.post('/login', async (req, res) => {
  try {
    await ensureUserAuthColumns();
    const { account, password, role } = req.body;
    const normalizedRole = normalizeRole(role);

    if (!account || !password) {
      return res.status(400).json({ success: false, message: '请输入账号和密码' });
    }

    const [users] = await db.query(
      'SELECT id, alipay_uid, account, nickname, avatar, phone, role, password, created_at FROM Users WHERE account = ?',
      [account]
    );
    const user = users[0];

    if (!user) {
      return res.status(404).json({ success: false, message: '账号不存在，请先注册' });
    }

    const passwordHash = hashPassword(password);
    if (user.password !== passwordHash) {
      return res.status(400).json({ success: false, message: '密码错误' });
    }

    if (user.role && user.role !== normalizedRole) {
      // 允许 admin 登录到 user，但阻止 user 登录到 admin
      if (normalizedRole === 'admin' && user.role !== 'admin') {
        const roleText = '普通用户';
        return res.status(400).json({
          success: false,
          message: `该账号已注册为${roleText}账号，无管理员权限`
        });
      }
    }

    return res.json({
      success: true,
      message: '登录成功',
      data: {
        token: `mock_token_${user.id}`,
        redirect_path: getRedirectPathByRole(user.role || normalizedRole),
        user: {
          id: user.id,
          alipay_uid: user.alipay_uid,
          account: user.account,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          role: user.role || normalizedRole,
          created_at: user.created_at
        }
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    return res.status(500).json({ success: false, message: '服务器内部错误' });
  }
});

// GET /api/auth/user/:id
// 获取用户信息
router.get('/user/:id', async (req, res) => {
  try {
    await ensureUserAuthColumns();
    const [users] = await db.query(
      'SELECT id, alipay_uid, account, nickname, avatar, phone, role, created_at FROM Users WHERE id = ?',
      [req.params.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    return res.json({ success: true, data: users[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: '服务器错误' });
  }
});

module.exports = router;
