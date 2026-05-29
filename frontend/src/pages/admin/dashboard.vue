<template>
  <view class="container">
    <view class="header-bg"></view>
    
    <view class="content">
      <!-- 统计卡片区 -->
      <view class="stats-board">
        <view class="stats-header">
          <text class="title">数据概览</text>
        </view>
        <view class="stats-grid">
          <view class="stats-item">
            <text class="stats-value">{{ stats.revenue }}</text>
            <text class="stats-label">总营收 (元)</text>
          </view>
          <view class="stats-item">
            <text class="stats-value">{{ stats.orders }}</text>
            <text class="stats-label">订单数</text>
          </view>
          <view class="stats-item">
            <text class="stats-value">{{ stats.equipments }}</text>
            <text class="stats-label">在库设备</text>
          </view>
          <view class="stats-item">
            <text class="stats-value">{{ stats.users }}</text>
            <text class="stats-label">用户数</text>
          </view>
        </view>
      </view>

      <!-- 操作区 -->
      <view class="action-board">
        <view class="action-header">
          <text class="title">商家操作</text>
        </view>
        <view class="action-list">
          <view class="action-item" @click="goToAddEquip">
            <view class="action-icon add-icon">+</view>
            <text class="action-text">上架新设备</text>
          </view>
          <view class="action-item" @click="showToast('订单管理功能开发中')">
            <view class="action-icon list-icon">≡</view>
            <text class="action-text">订单管理</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const stats = ref({
  users: 0,
  equipments: 0,
  orders: 0,
  revenue: 0
});

const fetchStats = async () => {
  try {
    uni.showLoading({ title: '加载中' });
    const res = await request({ url: '/admin/stats' });
    stats.value = res;
    uni.hideLoading();
  } catch (error) {
    uni.hideLoading();
    console.error(error);
  }
};

const goToAddEquip = () => {
  uni.navigateTo({ url: '/pages/admin/equipment-add' });
};

const showToast = (msg) => {
  uni.showToast({ title: msg, icon: 'none' });
};

onShow(() => {
  fetchStats();
});
</script>

<style>
.container {
  background-color: #F7F8FA;
  min-height: 100vh;
  position: relative;
}
.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 280rpx;
  background: linear-gradient(135deg, #FF8A00 0%, #FF5200 100%);
  border-bottom-left-radius: 40rpx;
  border-bottom-right-radius: 40rpx;
  z-index: 0;
}
.content {
  position: relative;
  z-index: 1;
  padding: 40rpx 32rpx;
}
.stats-board {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 40rpx 32rpx;
  box-shadow: 0 8rpx 24rpx rgba(255, 107, 0, 0.08);
  margin-bottom: 40rpx;
}
.stats-header, .action-header {
  margin-bottom: 32rpx;
  position: relative;
  padding-left: 20rpx;
}
.stats-header::before, .action-header::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8rpx;
  bottom: 8rpx;
  width: 8rpx;
  background-color: #FF6B00;
  border-radius: 4rpx;
}
.title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}
.stats-grid {
  display: flex;
  flex-wrap: wrap;
}
.stats-item {
  width: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32rpx;
}
.stats-value {
  font-size: 48rpx;
  font-weight: bold;
  color: #FF5200;
  margin-bottom: 8rpx;
}
.stats-label {
  font-size: 24rpx;
  color: #666;
}

.action-board {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 40rpx 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.03);
}
.action-list {
  display: flex;
  justify-content: space-around;
}
.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.action-icon {
  width: 110rpx;
  height: 110rpx;
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 56rpx;
  color: #fff;
  margin-bottom: 20rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 0, 0.3);
  transition: transform 0.2s;
}
.action-icon:active {
  transform: scale(0.95);
}
.list-icon {
  background: linear-gradient(135deg, #4facfe, #00f2fe);
  box-shadow: 0 8rpx 20rpx rgba(0, 242, 254, 0.3);
}
.action-text {
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
}
</style>
