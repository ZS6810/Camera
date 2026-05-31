-- 创建数据库
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS camera_rental DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE camera_rental;

-- ==========================================
-- 1. 用户表 (Users)
-- ==========================================
CREATE TABLE IF NOT EXISTS Users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '用户主键ID',
  account VARCHAR(50) UNIQUE COMMENT '登录账号',
  password VARCHAR(255) COMMENT '哈希密码',
  alipay_uid VARCHAR(100) UNIQUE COMMENT '支付宝开放平台唯一UID',
  nickname VARCHAR(50) NOT NULL DEFAULT '神秘摄影师' COMMENT '用户昵称',
  avatar VARCHAR(255) COMMENT '用户头像URL',
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user' COMMENT '账号类型: 普通用户/平台管理员',
  phone VARCHAR(20) UNIQUE COMMENT '绑定的手机号码',
  status TINYINT(1) NOT NULL DEFAULT 1 COMMENT '状态: 0-禁用, 1-正常',
  is_verified TINYINT(1) NOT NULL DEFAULT 0 COMMENT '实名认证状态: 0-未认证, 1-已认证',
  user_tier ENUM('regular', 'verified', 'official') NOT NULL DEFAULT 'regular' COMMENT '用户等级: 普通/认证/官方',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_role (role),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户信息表';

-- 插入默认的平台超级管理员账号 (账号: admin, 密码: admin123 对应哈希: 8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918)
INSERT IGNORE INTO Users (account, password, nickname, role) VALUES 
('admin', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', '超级管理员', 'admin');

-- ==========================================
-- 2. 设备/商品表 (Equipments)
-- (自营平台，所有设备均属于平台)
-- ==========================================
CREATE TABLE IF NOT EXISTS Equipments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '设备主键ID',
  name VARCHAR(100) NOT NULL COMMENT '设备名称/型号',
  category ENUM('camera', 'lens', 'accessory', 'drone', 'lighting') NOT NULL COMMENT '设备分类',
  brand VARCHAR(50) COMMENT '设备品牌(如Sony, Canon)',
  daily_price DECIMAL(10, 2) NOT NULL COMMENT '日租金(元)',
  deposit DECIMAL(10, 2) NOT NULL COMMENT '押金(元)',
  total_stock INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '总库存',
  available_stock INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '可用库存',
  description TEXT COMMENT '图文富文本介绍',
  image_url VARCHAR(255) COMMENT '主图URL',
  status TINYINT(1) NOT NULL DEFAULT 1 COMMENT '状态: 0-下架, 1-上架',
  view_count INT UNSIGNED DEFAULT 0 COMMENT '浏览量(用于热门排序)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='平台自营设备表';

-- ==========================================
-- 3. 订单表 (Orders)
-- ==========================================
CREATE TABLE IF NOT EXISTS Orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '订单内部主键',
  order_no VARCHAR(64) UNIQUE NOT NULL COMMENT '对外展示的业务订单号',
  user_id BIGINT UNSIGNED NOT NULL COMMENT '承租人ID',
  equipment_id BIGINT UNSIGNED NOT NULL COMMENT '设备ID',
  
  -- 租赁周期
  start_date DATE NOT NULL COMMENT '起租日期',
  end_date DATE NOT NULL COMMENT '归还日期',
  rent_days INT UNSIGNED NOT NULL COMMENT '租赁天数',
  
  -- 价格快照 (极其重要: 防止设备后期改价影响已有订单)
  snapshot_daily_price DECIMAL(10, 2) NOT NULL COMMENT '下单时的日租金',
  snapshot_deposit DECIMAL(10, 2) NOT NULL COMMENT '下单时的押金',
  
  -- 财务明细
  total_rent DECIMAL(10, 2) NOT NULL COMMENT '总租金',
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT '优惠券抵扣金额',
  total_amount DECIMAL(10, 2) NOT NULL COMMENT '实付总金额(租金+押金-优惠)',
  user_coupon_id BIGINT UNSIGNED COMMENT '使用的优惠券记录ID',
  
  -- 状态机
  status ENUM('unpaid', 'paid', 'shipping', 'renting', 'returning', 'completed', 'cancelled', 'refunded') DEFAULT 'unpaid' COMMENT '订单主状态',
  
  -- 支付与物流
  pay_trade_no VARCHAR(100) COMMENT '第三方支付流水号',
  pay_time TIMESTAMP NULL COMMENT '支付完成时间',
  tracking_no VARCHAR(100) COMMENT '发货物流单号',
  receiver_name VARCHAR(50) NOT NULL COMMENT '收货人姓名',
  receiver_phone VARCHAR(20) NOT NULL COMMENT '收货人电话',
  receiver_address VARCHAR(255) NOT NULL COMMENT '收货地址',
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE RESTRICT,
  FOREIGN KEY (equipment_id) REFERENCES Equipments(id) ON DELETE RESTRICT,
  FOREIGN KEY (user_coupon_id) REFERENCES UserCoupons(id) ON DELETE SET NULL,
  
  INDEX idx_order_no (order_no),
  INDEX idx_user_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='租赁订单表';

-- ==========================================
-- 4. 插入测试数据 (可选)
-- ==========================================
INSERT INTO Equipments (name, category, brand, daily_price, deposit, total_stock, available_stock, description, image_url) VALUES 
('Sony A7M4 全画幅微单', 'camera', 'Sony', 150.00, 10000.00, 5, 5, '索尼全画幅微单，3300万像素', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80'),
('Canon EOS R5', 'camera', 'Canon', 200.00, 15000.00, 3, 3, '佳能全画幅专微，8K视频拍摄', 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=400&q=80'),
('Sony FE 24-70mm f/2.8 GM II', 'lens', 'Sony', 100.00, 8000.00, 4, 4, '顶级标准变焦镜头', 'https://images.unsplash.com/photo-1616423640778-28d1b53229bd?auto=format&fit=crop&w=400&q=80'),
('DJI Mavic 3 Pro', 'drone', 'DJI', 250.00, 12000.00, 2, 2, '大疆哈苏航拍无人机', 'https://images.unsplash.com/photo-1579829366248-204fe8413f31?auto=format&fit=crop&w=400&q=80');

-- ==========================================
-- 5. 话题表 (Topics)
-- ==========================================
CREATE TABLE IF NOT EXISTS Topics (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL COMMENT '话题名称',
  use_count INT UNSIGNED DEFAULT 0 COMMENT '话题被使用次数',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='话题标签表';

-- ==========================================
-- 6. 帖子表 (Posts)
-- ==========================================
CREATE TABLE IF NOT EXISTS Posts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT '发布者ID',
  post_type ENUM('normal', 'travel', 'photography') NOT NULL DEFAULT 'normal' COMMENT '帖子类型',
  title VARCHAR(100) NOT NULL COMMENT '帖子标题',
  content TEXT COMMENT '帖子正文内容',
  location_name VARCHAR(100) COMMENT '位置名称',
  location_lon DECIMAL(10, 6) COMMENT '经度',
  location_lat DECIMAL(10, 6) COMMENT '纬度',
  status ENUM('draft', 'pending_review', 'published', 'rejected') DEFAULT 'pending_review' COMMENT '状态',
  view_count INT UNSIGNED DEFAULT 0 COMMENT '浏览量',
  like_count INT UNSIGNED DEFAULT 0 COMMENT '点赞数',
  collect_count INT UNSIGNED DEFAULT 0 COMMENT '收藏数',
  comment_count INT UNSIGNED DEFAULT 0 COMMENT '评论数',
  is_official TINYINT(1) DEFAULT 0 COMMENT '是否官方发布',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  INDEX idx_status_created (status, created_at),
  INDEX idx_post_type (post_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='帖子内容表';

-- ==========================================
-- 6.1 旅游路线表 (TravelRoutes)
-- ==========================================
CREATE TABLE IF NOT EXISTS TravelRoutes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id BIGINT UNSIGNED NOT NULL,
  day_number INT UNSIGNED NOT NULL COMMENT '第几天',
  location_name VARCHAR(100) NOT NULL COMMENT '地点名称',
  longitude DECIMAL(10, 6) COMMENT '经度',
  latitude DECIMAL(10, 6) COMMENT '纬度',
  description TEXT COMMENT '路线描述',
  image_url VARCHAR(255) COMMENT '地点图片',
  sort_order INT DEFAULT 0 COMMENT '同天内排序',
  FOREIGN KEY (post_id) REFERENCES Posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='旅游攻略路线表';

-- ==========================================
-- 6.2 帖子设备标签表 (PostEquipmentTags)
-- ==========================================
CREATE TABLE IF NOT EXISTS PostEquipmentTags (
  post_id BIGINT UNSIGNED NOT NULL,
  equipment_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (post_id, equipment_id),
  FOREIGN KEY (post_id) REFERENCES Posts(id) ON DELETE CASCADE,
  FOREIGN KEY (equipment_id) REFERENCES Equipments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='拍摄攻略设备标签表';

-- ==========================================
-- 7. 帖子媒体资源表 (PostMedia)
-- ==========================================
CREATE TABLE IF NOT EXISTS PostMedia (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id BIGINT UNSIGNED NOT NULL,
  media_url VARCHAR(255) NOT NULL COMMENT '媒体资源URL',
  media_type ENUM('image', 'video') DEFAULT 'image' COMMENT '资源类型',
  sort_order INT DEFAULT 0 COMMENT '排序',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES Posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='帖子媒体资源表';

-- ==========================================
-- 8. 帖子-话题关联表 (PostTopics)
-- ==========================================
CREATE TABLE IF NOT EXISTS PostTopics (
  post_id BIGINT UNSIGNED NOT NULL,
  topic_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (post_id, topic_id),
  FOREIGN KEY (post_id) REFERENCES Posts(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES Topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='帖子话题关联表';

-- ==========================================
-- 9. 帖子草稿箱表 (PostDrafts)
-- ==========================================
CREATE TABLE IF NOT EXISTS PostDrafts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  draft_data JSON NOT NULL COMMENT '草稿内容(JSON)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  INDEX idx_user_updated (user_id, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='帖子草稿表';

-- ==========================================
-- 10. 用户交互表 (UserInteractions)
-- ==========================================
CREATE TABLE IF NOT EXISTS UserInteractions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  target_id BIGINT UNSIGNED NOT NULL COMMENT '目标ID(如帖子ID)',
  target_type ENUM('post', 'comment') DEFAULT 'post' COMMENT '目标类型',
  interaction_type ENUM('like', 'collect') NOT NULL COMMENT '交互类型',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_user_target_interaction (user_id, target_id, target_type, interaction_type),
  FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户点赞收藏交互表';

-- ==========================================
-- 11. 优惠券模板表 (CouponTemplates)
-- ==========================================
CREATE TABLE IF NOT EXISTS CouponTemplates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '优惠券名称',
  type ENUM('full_reduction', 'discount') NOT NULL COMMENT '满减或折扣',
  face_value DECIMAL(10, 2) NOT NULL COMMENT '面值或折扣率(如8.5折即85)',
  min_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT '使用门槛',
  start_time DATETIME NOT NULL COMMENT '有效期起',
  end_time DATETIME NOT NULL COMMENT '有效期止',
  total_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '发放总量',
  issued_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '已发放量',
  limit_per_user INT UNSIGNED NOT NULL DEFAULT 1 COMMENT '每人限领',
  applicable_category ENUM('all', 'camera', 'lens', 'accessory', 'drone', 'lighting') DEFAULT 'all' COMMENT '适用分类',
  applicable_equipment_id BIGINT UNSIGNED COMMENT '指定设备ID(可选)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (applicable_equipment_id) REFERENCES Equipments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='优惠券模板表';

-- ==========================================
-- 12. 用户优惠券表 (UserCoupons)
-- ==========================================
CREATE TABLE IF NOT EXISTS UserCoupons (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  template_id BIGINT UNSIGNED NOT NULL,
  status ENUM('unused', 'used', 'expired') DEFAULT 'unused' COMMENT '状态',
  order_id BIGINT UNSIGNED COMMENT '核销订单ID',
  receive_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  use_time TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  FOREIGN KEY (template_id) REFERENCES CouponTemplates(id) ON DELETE CASCADE,
  INDEX idx_user_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户领取优惠券记录表';

-- ==========================================
-- 13. 支付记录表 (PaymentRecords)
-- ==========================================
CREATE TABLE IF NOT EXISTS PaymentRecords (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  payment_method ENUM('alipay', 'wechat') DEFAULT 'alipay' COMMENT '支付方式',
  amount DECIMAL(10, 2) NOT NULL COMMENT '交易金额',
  status ENUM('pending', 'success', 'failed', 'refunded', 'partial_refunded') DEFAULT 'pending' COMMENT '支付状态',
  trade_no VARCHAR(100) UNIQUE COMMENT '第三方交易流水号',
  callback_time TIMESTAMP NULL COMMENT '回调时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES Orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='支付流水记录表';

-- ==========================================
-- 14. 物流表 (Shipments)
-- ==========================================
CREATE TABLE IF NOT EXISTS Shipments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  type ENUM('send', 'return') DEFAULT 'send' COMMENT '正向发货/逆向归还',
  company_code VARCHAR(50) COMMENT '快递公司编码',
  tracking_no VARCHAR(100) COMMENT '快递单号',
  status ENUM('pending', 'shipped', 'in_transit', 'delivered', 'signed') DEFAULT 'pending' COMMENT '物流状态',
  ship_time TIMESTAMP NULL COMMENT '发货时间',
  sign_time TIMESTAMP NULL COMMENT '签收时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES Orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单物流表';

-- ==========================================
-- 15. 物流轨迹表 (ShipmentTracks)
-- ==========================================
CREATE TABLE IF NOT EXISTS ShipmentTracks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shipment_id BIGINT UNSIGNED NOT NULL,
  track_time TIMESTAMP NOT NULL COMMENT '轨迹发生时间',
  location VARCHAR(100) COMMENT '当前地点',
  description VARCHAR(255) NOT NULL COMMENT '状态描述',
  FOREIGN KEY (shipment_id) REFERENCES Shipments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物流轨迹明细表';

SET FOREIGN_KEY_CHECKS = 1;