<template>
  <view class="page-container">
    <!-- 顶部沉浸式背景与搜索框 -->
    <view class="header-bg">
      <view class="search-bar" @click="goToCategory">
        <text class="search-icon">🔍</text>
        <text class="search-text">搜索您需要的摄影设备</text>
      </view>
    </view>
    
    <view class="content-wrap">
      <!-- 轮播图 -->
      <swiper class="banner" indicator-dots autoplay circular indicator-active-color="#ff6b00" indicator-color="rgba(255,255,255,0.6)">
        <swiper-item v-for="(item, index) in banners" :key="index">
          <image class="banner-img" :src="item.image" mode="aspectFill"></image>
        </swiper-item>
      </swiper>

      <!-- 热门推荐模块 -->
      <view class="section">
        <view class="section-header">
          <text class="title">🔥 热门推荐</text>
          <text class="more" @click="goToCategory">查看更多 ></text>
        </view>
        <view class="equip-grid">
          <view class="equip-card" v-for="item in hotEquipments" :key="item.id" @click="goToDetail(item.id)">
            <view class="img-wrapper">
              <image class="equip-img" :src="item.image_url" mode="aspectFill"></image>
              <view class="stock-badge" v-if="item.stock <= 0">已租完</view>
            </view>
            <view class="equip-info">
              <text class="equip-name">{{ item.name }}</text>
              <view class="tags">
                <text class="tag">免押金</text>
                <text class="tag">顺丰包邮</text>
              </view>
              <view class="price-row">
                <view class="equip-price">
                  <text class="price-symbol">¥</text>
                  <text class="price-num">{{ item.daily_price }}</text>
                  <text class="price-unit">/天</text>
                </view>
                <view class="rent-btn">租赁</view>
              </view>
            </view>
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

const banners = ref([
  { image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80' },
  { image: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80' }
]);

const hotEquipments = ref([]);

const fetchHotEquipments = async () => {
  try {
    const res = await request({ url: '/equipments/hot' });
    hotEquipments.value = res;
  } catch (error) {
    console.error('Failed to fetch hot equipments', error);
  }
};

const goToDetail = (id) => {
  uni.navigateTo({ url: `/pages/detail/detail?id=${id}` });
};

const goToCategory = () => {
  uni.navigateTo({ url: '/pages/category/category' });
};

onShow(() => {
  fetchHotEquipments();
});
</script>

<style>
.page-container {
  background-color: #F7F8FA;
  min-height: 100vh;
  padding-bottom: 40rpx;
}
.header-bg {
  height: 280rpx;
  background: linear-gradient(135deg, #FF8A00 0%, #FF5200 100%);
  border-bottom-left-radius: 40rpx;
  border-bottom-right-radius: 40rpx;
  padding: 20rpx 32rpx;
  position: relative;
}
.search-bar {
  background-color: rgba(255, 255, 255, 0.95);
  height: 72rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  padding: 0 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(255, 107, 0, 0.2);
  transition: all 0.2s;
}
.search-bar:active {
  background-color: #ffffff;
  transform: scale(0.98);
}
.search-icon {
  font-size: 32rpx;
  margin-right: 16rpx;
}
.search-text {
  font-size: 28rpx;
  color: #999;
}

.content-wrap {
  margin-top: -160rpx;
  padding: 0 32rpx;
  position: relative;
  z-index: 10;
}
.banner {
  height: 300rpx;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.08);
  background-color: #eee;
}
.banner-img {
  width: 100%;
  height: 100%;
}

.section {
  margin-top: 48rpx;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 24rpx;
}
.title {
  font-size: 36rpx;
  font-weight: 600;
  color: #333;
}
.more {
  font-size: 26rpx;
  color: #999;
}

.equip-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}
.equip-card {
  width: 48%;
  background-color: #fff;
  border-radius: 24rpx;
  margin-bottom: 24rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.03);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.equip-card:active {
  transform: scale(0.96);
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.02);
}
.img-wrapper {
  position: relative;
  width: 100%;
  height: 320rpx;
}
.equip-img {
  width: 100%;
  height: 100%;
  background-color: #f0f0f0;
}
.stock-badge {
  position: absolute;
  top: 16rpx;
  left: 16rpx;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}
.equip-info {
  padding: 20rpx;
}
.equip-name {
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
  height: 78rpx;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-bottom: 12rpx;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 16rpx;
}
.tag {
  font-size: 20rpx;
  color: #FF6B00;
  background-color: rgba(255, 107, 0, 0.08);
  padding: 4rpx 10rpx;
  border-radius: 6rpx;
  margin-right: 8rpx;
  margin-bottom: 8rpx;
}
.price-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.equip-price {
  color: #FF5200;
  font-weight: 600;
  display: flex;
  align-items: baseline;
}
.price-symbol { font-size: 22rpx; margin-right: 2rpx; }
.price-num { font-size: 34rpx; }
.price-unit { font-size: 22rpx; color: #999; font-weight: normal; margin-left: 4rpx; }
.rent-btn {
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  font-size: 22rpx;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  font-weight: 500;
}
</style>
