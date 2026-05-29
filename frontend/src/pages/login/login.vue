<template>
  <view class="login-container">
    <!-- 顶部返回和标题 -->
    <view class="header-nav">
      <view class="back-btn" @click="goBack">
        <text class="back-icon">←</text>
      </view>
    </view>

    <!-- 品牌区 -->
    <view class="brand-area">
      <view class="logo-box">
        <text class="logo-icon">📸</text>
      </view>
      <text class="brand-title">欢迎来到光影租赁</text>
      <text class="brand-sub">专业摄影设备租赁平台</text>
    </view>

    <!-- 登录注册表单区 -->
    <view class="form-area">
      <view class="mode-tabs">
        <view class="tab-item" :class="{ active: authMode === 'login' }" @click="authMode = 'login'">登录</view>
        <view class="tab-item" :class="{ active: authMode === 'register' }" v-if="selectedRole !== 'admin'" @click="authMode = 'register'">注册</view>
      </view>

      <!-- 角色选择 (美化为卡片式) -->
      <view class="role-selector">
        <view class="role-card" :class="{ active: selectedRole === 'user' }" @click="selectedRole = 'user'">
          <text class="role-icon">👤</text>
          <text class="role-name">普通用户</text>
        </view>
        <view class="role-card" :class="{ active: selectedRole === 'admin' }" @click="selectAdminRole">
          <text class="role-icon">💻</text>
          <text class="role-name">平台管理</text>
        </view>
      </view>

      <!-- 输入框 -->
      <view class="input-group">
        <view class="input-item">
          <text class="input-icon">📱</text>
          <input class="input-field" v-model="authForm.account" placeholder="请输入账号 (至少4位)" placeholder-style="color: #ccc;" />
        </view>
        
        <view class="input-item">
          <text class="input-icon">🔒</text>
          <input class="input-field" v-model="authForm.password" type="password" placeholder="请输入密码 (至少6位)" placeholder-style="color: #ccc;" />
        </view>

        <view class="input-item" v-if="authMode === 'register'">
          <text class="input-icon">✏️</text>
          <input class="input-field" v-model="authForm.nickname" placeholder="请输入您的昵称 (可选)" placeholder-style="color: #ccc;" />
        </view>
      </view>

      <!-- 提交按钮 -->
      <view class="submit-btn" hover-class="submit-btn-hover" @click="submitAuth">
        <text>{{ authMode === 'login' ? '立即登录' : '注册并登录' }}</text>
      </view>
      
      <!-- 底部协议语 -->
      <view class="agreement-area">
        <text class="agree-text">登录即代表您同意《光影租赁用户协议》</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { request } from '../../utils/api';

const authMode = ref('login');
const selectedRole = ref('user');
const authForm = ref({
  account: '',
  password: '',
  nickname: ''
});
const defaultAvatar = 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80';

const goBack = () => {
  uni.navigateBack();
};

const selectAdminRole = () => {
  selectedRole.value = 'admin';
  authMode.value = 'login'; // 管理员不允许注册，只能登录
};

const submitAuth = async () => {
  const role = selectedRole.value;
  if (!authForm.value.account || !authForm.value.password) {
    uni.showToast({ title: '请输入账号和密码', icon: 'none' });
    return;
  }
  if (role === 'admin' && authMode.value === 'register') {
    uni.showToast({ title: '平台管理员不支持公开注册', icon: 'none' });
    return;
  }

  uni.showLoading({ title: '处理中...' });
  try {
    const res = await request({
      url: authMode.value === 'login' ? '/auth/login' : '/auth/register',
      method: 'POST',
      data: {
        account: authForm.value.account.trim(),
        password: authForm.value.password,
        nickname: authForm.value.nickname || authForm.value.account.trim(),
        avatar: defaultAvatar,
        role
      }
    });

    uni.setStorageSync('user', res.user);
    uni.setStorageSync('token', res.token);
    
    uni.hideLoading();
    uni.showToast({ title: authMode.value === 'login' ? '登录成功' : '注册成功', icon: 'success' });

    setTimeout(() => {
      // 按账号类型自动跳转
      if (res.redirect_path) {
        if (res.user.role === 'admin') {
          uni.reLaunch({ url: res.redirect_path });
        } else {
          uni.switchTab({ url: res.redirect_path });
        }
      } else {
        uni.navigateBack();
      }
    }, 800);
  } catch (error) {
    uni.hideLoading();
    console.error('认证失败', error);
  }
};
</script>

<style>
.login-container {
  min-height: 100vh;
  background-color: #fff;
  display: flex;
  flex-direction: column;
}

/* 顶部导航 */
.header-nav {
  padding: 40rpx 32rpx;
  padding-top: calc(40rpx + env(safe-area-inset-top));
}
.back-btn {
  width: 64rpx;
  height: 64rpx;
  border-radius: 32rpx;
  background-color: #F7F8FA;
  display: flex;
  align-items: center;
  justify-content: center;
}
.back-icon {
  font-size: 36rpx;
  color: #333;
  font-weight: bold;
}

/* 品牌展示区 */
.brand-area {
  padding: 40rpx 60rpx 60rpx;
  display: flex;
  flex-direction: column;
}
.logo-box {
  width: 120rpx;
  height: 120rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32rpx;
  box-shadow: 0 8rpx 24rpx rgba(255, 107, 0, 0.3);
}
.logo-icon {
  font-size: 64rpx;
}
.brand-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}
.brand-sub {
  font-size: 28rpx;
  color: #999;
}

/* 表单区 */
.form-area {
  flex: 1;
  background-color: #F7F8FA;
  border-top-left-radius: 48rpx;
  border-top-right-radius: 48rpx;
  padding: 60rpx 48rpx;
  box-shadow: 0 -4rpx 24rpx rgba(0,0,0,0.03);
}

.mode-tabs {
  display: flex;
  margin-bottom: 48rpx;
  position: relative;
}
.tab-item {
  margin-right: 48rpx;
  font-size: 32rpx;
  color: #999;
  font-weight: 500;
  padding-bottom: 12rpx;
  transition: all 0.3s;
  position: relative;
}
.tab-item.active {
  color: #333;
  font-size: 40rpx;
  font-weight: bold;
}
.tab-item.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 32rpx;
  height: 8rpx;
  background: linear-gradient(90deg, #FF8A00, #FF5200);
  border-radius: 4rpx;
}

.role-selector {
  display: flex;
  justify-content: space-between;
  margin-bottom: 40rpx;
}
.role-card {
  width: 48%;
  background-color: #fff;
  border-radius: 20rpx;
  padding: 24rpx 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid transparent;
  transition: all 0.2s;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
}
.role-card.active {
  background-color: rgba(255, 107, 0, 0.05);
  border-color: #FF8A00;
}
.role-icon {
  font-size: 32rpx;
  margin-right: 12rpx;
}
.role-name {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}
.role-card.active .role-name {
  color: #FF5200;
  font-weight: bold;
}

.input-group {
  margin-bottom: 60rpx;
}
.input-item {
  display: flex;
  align-items: center;
  background-color: #fff;
  height: 100rpx;
  border-radius: 50rpx;
  padding: 0 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
}
.input-icon {
  font-size: 32rpx;
  margin-right: 20rpx;
  color: #999;
}
.input-field {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

.submit-btn {
  height: 100rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  border-radius: 50rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12rpx 24rpx rgba(255, 107, 0, 0.25);
  transition: all 0.2s;
}
.submit-btn text {
  color: #fff;
  font-size: 34rpx;
  font-weight: bold;
  letter-spacing: 2rpx;
}
.submit-btn-hover {
  transform: translateY(2rpx);
  box-shadow: 0 6rpx 12rpx rgba(255, 107, 0, 0.2);
}

.agreement-area {
  margin-top: 40rpx;
  text-align: center;
}
.agree-text {
  font-size: 24rpx;
  color: #999;
}
</style>
