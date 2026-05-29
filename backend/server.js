const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// 中间件配置
app.use(cors());
app.use(express.json()); // 解析 JSON 请求体
app.use(express.urlencoded({ extended: true })); // 解析 URL-encoded 请求体

// 静态文件目录，让上传的图片可以通过 URL 直接访问
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 基础路由测试
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to 光影租赁 API' });
});

// 注册路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/equipments', require('./routes/equipments'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/topics', require('./routes/topics'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/logistics', require('./routes/logistics'));

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
});
