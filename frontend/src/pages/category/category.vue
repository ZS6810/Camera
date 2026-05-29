<template>
  <view class="page-container">
    <!-- 顶部搜索框 -->
    <view class="search-header">
      <view class="search-bar">
        <text class="search-icon">🔍</text>
        <input class="search-input" placeholder="搜索您需要的设备" v-model="keyword" @confirm="onSearch" confirm-type="search" />
        <view class="clear-btn" v-if="keyword" @click="clearSearch">×</view>
      </view>
    </view>
    
    <view class="category-layout">
      <!-- 左侧边栏 -->
      <scroll-view class="sidebar" scroll-y>
        <view 
          class="sidebar-item" 
          :class="{ active: currentCategory === 'camera' }" 
          @click="switchCategory('camera')">
          <text class="sidebar-text">相机</text>
        </view>
        <view 
          class="sidebar-item" 
          :class="{ active: currentCategory === 'lens' }" 
          @click="switchCategory('lens')">
          <text class="sidebar-text">镜头</text>
        </view>
        <view 
          class="sidebar-item" 
          :class="{ active: currentCategory === 'accessory' }" 
          @click="switchCategory('accessory')">
          <text class="sidebar-text">配件</text>
        </view>
      </scroll-view>
      
      <!-- 右侧商品列表 -->
      <scroll-view class="main-content" scroll-y>
        <view class="equip-list">
          <view class="equip-item" v-for="item in equipments" :key="item.id" @click="goToDetail(item.id)">
            <view class="img-wrapper">
              <image class="equip-img" :src="item.image_url" mode="aspectFill"></image>
              <view class="stock-badge" v-if="item.stock <= 0">已租完</view>
            </view>
            <view class="equip-info">
              <text class="equip-name">{{ item.name }}</text>
              <view class="tags">
                <text class="tag">库存 {{ item.stock }}</text>
                <text class="tag">押金 ¥{{ item.deposit }}</text>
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
          
          <!-- 空状态 -->
          <view class="empty-state" v-if="equipments.length === 0">
            <text class="empty-icon">📭</text>
            <text class="empty-text">暂无该分类设备</text>
          </view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const currentCategory = ref('camera');
const keyword = ref('');
const equipments = ref([]);

const fetchEquipments = async () => {
  try {
    const res = await request({ 
      url: `/equipments?category=${currentCategory.value}&keyword=${keyword.value}` 
    });
    equipments.value = res;
  } catch (error) {
    console.error(error);
  }
};

const switchCategory = (category) => {
  currentCategory.value = category;
  keyword.value = '';
  fetchEquipments();
};

const onSearch = () => {
  currentCategory.value = ''; // 搜索时清除分类限制
  fetchEquipments();
};

const clearSearch = () => {
  keyword.value = '';
  currentCategory.value = 'camera';
  fetchEquipments();
};

const goToDetail = (id) => {
  uni.navigateTo({ url: `/pages/detail/detail?id=${id}` });
};

onShow(() => {
  fetchEquipments();
});
</script>

<style>
.page-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #F7F8FA;
}
.search-header {
  background-color: #fff;
  padding: 16rpx 32rpx;
  z-index: 10;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.02);
}
.search-bar {
  background-color: #F5F5F5;
  height: 72rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  padding: 0 24rpx;
}
.search-icon {
  font-size: 32rpx;
  color: #999;
  margin-right: 12rpx;
}
.search-input {
  flex: 1;
  font-size: 28rpx;
  color: #333;
}
.clear-btn {
  width: 40rpx;
  height: 40rpx;
  border-radius: 20rpx;
  background-color: #ccc;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  margin-left: 12rpx;
}

.category-layout {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* 左侧边栏 */
.sidebar {
  width: 200rpx;
  background-color: #F7F8FA;
  height: 100%;
}
.sidebar-item {
  height: 110rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: background-color 0.2s;
}
.sidebar-text {
  font-size: 28rpx;
  color: #666;
}
.sidebar-item.active {
  background-color: #fff;
}
.sidebar-item.active .sidebar-text {
  color: #333;
  font-weight: 600;
}
.sidebar-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  height: 32rpx;
  width: 8rpx;
  background-color: #FF6B00;
  border-radius: 0 8rpx 8rpx 0;
}

/* 右侧主内容 */
.main-content {
  flex: 1;
  background-color: #fff;
  height: 100%;
}
.equip-list {
  padding: 24rpx;
}
.equip-item {
  display: flex;
  margin-bottom: 32rpx;
  padding-bottom: 32rpx;
  border-bottom: 1rpx solid #F0F0F0;
}
.equip-item:last-child {
  border-bottom: none;
}
.img-wrapper {
  position: relative;
  width: 180rpx;
  height: 180rpx;
  border-radius: 16rpx;
  overflow: hidden;
  margin-right: 24rpx;
  background-color: #F5F5F5;
  flex-shrink: 0;
}
.equip-img {
  width: 100%;
  height: 100%;
}
.stock-badge {
  position: absolute;
  top: 0;
  left: 0;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-bottom-right-radius: 12rpx;
}
.equip-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.equip-name {
  font-size: 30rpx;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin-top: 12rpx;
  margin-bottom: auto;
}
.tag {
  font-size: 20rpx;
  color: #666;
  background-color: #F5F5F5;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
  margin-right: 12rpx;
  margin-bottom: 8rpx;
}
.price-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: 12rpx;
}
.equip-price {
  color: #FF5200;
  font-weight: 600;
  display: flex;
  align-items: baseline;
}
.price-symbol { font-size: 24rpx; margin-right: 2rpx; }
.price-num { font-size: 36rpx; }
.price-unit { font-size: 24rpx; color: #999; font-weight: normal; margin-left: 4rpx; }
.rent-btn {
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  font-size: 24rpx;
  padding: 10rpx 28rpx;
  border-radius: 24rpx;
  font-weight: 500;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 160rpx;
}
.empty-icon {
  font-size: 80rpx;
  margin-bottom: 24rpx;
}
.empty-text {
  color: #999;
  font-size: 28rpx;
}
</style>
