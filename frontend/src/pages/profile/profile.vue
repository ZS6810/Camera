<template>
  <view class="page-container">
    <view class="header">
      <!-- 已登录状态 -->
      <view class="user-info" v-if="user">
        <image class="avatar" :src="user.avatar || defaultAvatar" mode="aspectFill"></image>
        <view class="info-text">
          <text class="nickname">{{ user.nickname }}</text>
          <text class="role-tag">{{ user.role === 'admin' ? '平台管理员' : '普通用户' }}</text>
          <text class="uid">账号ID: {{ user.account || user.alipay_uid }}</text>
        </view>
      </view>

      <!-- 未登录状态：登录入口 -->
      <view class="login-area" v-else @click="goToLogin">
        <view class="unauth-box">
          <view class="avatar-placeholder">
            <text class="placeholder-icon">👤</text>
          </view>
          <view class="unauth-text">
            <text class="unauth-title">登录 / 注册</text>
            <text class="unauth-sub">点击解锁更多服务</text>
          </view>
          <text class="arrow-right">></text>
        </view>
      </view>
    </view>

    <!-- 菜单列表 -->
    <view class="menu-list">
      <view class="menu-item" @click="goToMyPosts" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">📝</text>
          <text class="menu-text">我的帖子</text>
        </view>
        <text class="arrow">></text>
      </view>

      <!-- 优惠券入口 -->
      <view class="menu-item" @click="goToCoupon" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">🎫</text>
          <text class="menu-text">我的优惠券</text>
        </view>
        <text class="arrow">></text>
      </view>

      <view class="menu-item" @click="goToOrders" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">📋</text>
          <text class="menu-text">全部订单</text>
        </view>
        <text class="arrow">></text>
      </view>
      
      <view class="menu-item" @click="showToast('实名认证功能开发中')" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">🛡️</text>
          <text class="menu-text">实名认证</text>
        </view>
        <text class="arrow">></text>
      </view>
      
      <view class="menu-item" @click="showToast('客服功能开发中')" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">🎧</text>
          <text class="menu-text">联系客服</text>
        </view>
        <text class="arrow">></text>
      </view>
      
      <!-- 管理员专属入口 -->
      <view class="menu-item merchant-entry" v-if="user && user.role === 'admin'" @click="goToAdmin" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">💻</text>
          <text class="menu-text highlight">进入管理后台</text>
        </view>
        <text class="arrow">></text>
      </view>
      
      <!-- 退出登录 -->
      <view class="menu-item logout-entry" v-if="user" @click="handleLogout" hover-class="menu-item-hover">
        <view class="menu-left">
          <text class="menu-icon">🚪</text>
          <text class="menu-text danger">退出当前账号</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

const user = ref(null);
const defaultAvatar = 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80';

const checkLogin = () => {
  const userInfo = uni.getStorageSync('user');
  if (userInfo) {
    user.value = userInfo;
  } else {
    user.value = null;
  }
};

const goToLogin = () => {
  uni.navigateTo({ url: '/pages/login/login' });
};

const handleLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    confirmColor: '#FF6B00',
    success: (res) => {
      if (res.confirm) {
        uni.removeStorageSync('user');
        uni.removeStorageSync('token');
        user.value = null;
        uni.showToast({ title: '已安全退出', icon: 'none' });
      }
    }
  });
};

const goToOrders = () => {
  if (!user.value) {
    goToLogin();
    return;
  }
  uni.switchTab({ url: '/pages/order/order' });
};

const goToMyPosts = () => {
  if (!user.value) {
    goToLogin();
    return;
  }
  uni.navigateTo({ url: '/pages/post/my-posts' });
};

const goToCoupon = () => {
  if (!user.value) {
    goToLogin();
    return;
  }
  uni.navigateTo({ url: '/pages/coupon/index' });
};

const goToAdmin = () => {
  uni.navigateTo({ url: '/pages/admin/dashboard' });
};

const showToast = (msg) => {
  uni.showToast({ title: msg, icon: 'none' });
};

onShow(() => {
  checkLogin();
});
</script>

<style>
.page-container {
  background-color: #F7F8FA;
  min-height: 100vh;
}
.header {
  background: linear-gradient(135deg, #FF8A00 0%, #FF5200 100%);
  padding: 80rpx 40rpx 80rpx;
  color: #fff;
  border-bottom-left-radius: 48rpx;
  border-bottom-right-radius: 48rpx;
  box-shadow: 0 8rpx 32rpx rgba(255, 107, 0, 0.2);
  margin-bottom: 40rpx;
}
.user-info {
  display: flex;
  align-items: center;
}
.avatar {
  width: 140rpx;
  height: 140rpx;
  border-radius: 70rpx;
  border: 6rpx solid rgba(255, 255, 255, 0.3);
  margin-right: 32rpx;
  background-color: #eee;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
}
.info-text {
  display: flex;
  flex-direction: column;
}
.role-tag {
  font-size: 22rpx;
  color: #FF5200;
  background: #fff;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  align-self: flex-start;
  margin-bottom: 12rpx;
  font-weight: 600;
}
.nickname {
  font-size: 40rpx;
  font-weight: 600;
  margin-bottom: 12rpx;
  line-height: 1.2;
}
.uid {
  font-size: 24rpx;
  opacity: 0.9;
  background: rgba(0,0,0,0.15);
  padding: 6rpx 20rpx;
  border-radius: 24rpx;
}

/* 未登录状态样式 */
.login-area {
  width: 100%;
}
.unauth-box {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
}
.avatar-placeholder {
  width: 130rpx;
  height: 130rpx;
  border-radius: 65rpx;
  background-color: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 32rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.4);
}
.placeholder-icon {
  font-size: 64rpx;
  opacity: 0.8;
}
.unauth-text {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.unauth-title {
  font-size: 44rpx;
  font-weight: bold;
  margin-bottom: 12rpx;
}
.unauth-sub {
  font-size: 26rpx;
  opacity: 0.8;
}
.arrow-right {
  font-size: 40rpx;
  font-family: consolas;
  opacity: 0.6;
}

/* 菜单列表样式 */
.menu-list {
  background-color: #fff;
  border-radius: 24rpx;
  margin: 0 32rpx 40rpx;
  box-shadow: 0 4rpx 24rpx rgba(0,0,0,0.03);
  overflow: hidden;
}
.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 36rpx 40rpx;
  border-bottom: 1rpx solid #F5F5F5;
  transition: background-color 0.2s;
}
.menu-item-hover {
  background-color: #F9F9F9;
}
.menu-item:last-child {
  border-bottom: none;
}
.menu-left {
  display: flex;
  align-items: center;
}
.menu-icon {
  font-size: 36rpx;
  margin-right: 20rpx;
}
.menu-text {
  font-size: 30rpx;
  color: #333;
}
.menu-text.highlight {
  color: #FF6B00;
  font-weight: 600;
}
.menu-text.danger {
  color: #FF3B30;
}
.arrow {
  color: #ccc;
  font-family: consolas;
  font-size: 32rpx;
}
.merchant-entry {
  background-color: rgba(255, 107, 0, 0.02);
}
</style>
