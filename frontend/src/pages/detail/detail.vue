<template>
  <view class="page-container" v-if="equipment">
    <image class="header-img" :src="equipment.image_url" mode="aspectFill"></image>
    
    <view class="content-wrap">
      <view class="info-card">
        <view class="price-wrap">
          <text class="price-symbol">¥</text>
          <text class="price-num">{{ equipment.daily_price }}</text>
          <text class="price-unit">/天</text>
        </view>
        <text class="equip-name">{{ equipment.name }}</text>
        <view class="tags">
          <text class="tag">押金 ¥{{ equipment.deposit }}</text>
          <text class="tag">库存 {{ equipment.stock }}件</text>
          <text class="tag">顺丰包邮</text>
        </view>
      </view>
      
      <view class="desc-card">
        <view class="section-title">
          <text class="title-text">设备参数介绍</text>
        </view>
        <text class="desc-text">{{ equipment.description || '暂无详细介绍' }}</text>
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar">
      <view class="home-btn" @click="goHome">
        <text class="home-icon">🏠</text>
        <text class="home-text">首页</text>
      </view>
      <view class="rent-btn" :class="{ disabled: equipment.stock <= 0 }" @click="goToCheckout">
        <text>{{ equipment.stock > 0 ? '立即租赁' : '暂无库存' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const equipment = ref(null);
const currentId = ref(null);

const fetchDetail = async (id) => {
  try {
    const res = await request({ url: `/equipments/${id}` });
    equipment.value = res;
  } catch (error) {
    console.error(error);
  }
};

const goHome = () => {
  uni.switchTab({ url: '/pages/index/index' });
};

const goToCheckout = () => {
  if (equipment.stock <= 0) return;
  uni.navigateTo({
    url: `/pages/checkout/checkout?id=${equipment.value.id}`
  });
};

onLoad((options) => {
  if (options.id) {
    currentId.value = options.id;
    fetchDetail(options.id);
  }
});

onShow(() => {
  if (currentId.value) {
    fetchDetail(currentId.value);
  }
});
</script>

<style>
.page-container {
  padding-bottom: 160rpx;
  background-color: #F7F8FA;
  min-height: 100vh;
}
.header-img {
  width: 100%;
  height: 600rpx;
  background-color: #eee;
}

.content-wrap {
  padding: 0 32rpx;
  margin-top: -40rpx;
  position: relative;
  z-index: 10;
}

.info-card {
  background-color: #fff;
  padding: 40rpx 32rpx;
  border-radius: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.04);
}
.price-wrap {
  color: #FF5200;
  margin-bottom: 16rpx;
  display: flex;
  align-items: baseline;
}
.price-symbol { font-size: 32rpx; margin-right: 4rpx; font-weight: 600; }
.price-num { font-size: 56rpx; font-weight: bold; }
.price-unit { font-size: 26rpx; color: #999; margin-left: 8rpx; font-weight: normal; }

.equip-name {
  font-size: 36rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 24rpx;
  display: block;
  line-height: 1.4;
}
.tags {
  display: flex;
  flex-wrap: wrap;
}
.tag {
  font-size: 22rpx;
  color: #FF6B00;
  background-color: rgba(255, 107, 0, 0.08);
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
  margin-right: 16rpx;
  margin-bottom: 12rpx;
}

.desc-card {
  background-color: #fff;
  padding: 40rpx 32rpx;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.04);
}
.section-title {
  margin-bottom: 24rpx;
  position: relative;
  padding-left: 20rpx;
}
.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8rpx;
  bottom: 8rpx;
  width: 8rpx;
  background-color: #FF6B00;
  border-radius: 4rpx;
}
.title-text {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}
.desc-text {
  font-size: 28rpx;
  color: #666;
  line-height: 1.8;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 120rpx;
  background-color: #fff;
  display: flex;
  align-items: center;
  padding: 0 32rpx;
  box-shadow: 0 -4rpx 24rpx rgba(0,0,0,0.06);
  padding-bottom: env(safe-area-inset-bottom);
}
.home-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-right: 40rpx;
}
.home-icon {
  font-size: 40rpx;
  margin-bottom: 4rpx;
}
.home-text {
  font-size: 22rpx;
  color: #666;
}
.rent-btn {
  flex: 1;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 600;
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 0, 0.2);
  transition: transform 0.2s;
}
.rent-btn:active {
  transform: scale(0.98);
}
.rent-btn.disabled {
  background: #ccc;
  box-shadow: none;
  color: #fff;
}
</style>
