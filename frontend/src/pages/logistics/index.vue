<template>
  <view class="page-container">
    <view class="header-bg"></view>
    
    <view class="content" v-if="shipment">
      <view class="shipment-card">
        <view class="company-info">
          <text class="company-name">{{ shipment.company_code || '顺丰速运' }}</text>
          <text class="tracking-no">{{ shipment.tracking_no }}</text>
        </view>
        <view class="status-tag" :class="shipment.status">{{ getStatusText(shipment.status) }}</view>
      </view>

      <view class="track-card">
        <view class="track-header">物流追踪</view>
        <view class="track-list" v-if="shipment.tracks && shipment.tracks.length > 0">
          <view class="track-item" v-for="(track, index) in shipment.tracks" :key="track.id" :class="{ 'first-item': index === 0 }">
            <view class="track-line"></view>
            <view class="track-dot"></view>
            <view class="track-content">
              <text class="track-desc">{{ track.description }}</text>
              <text class="track-time">{{ formatTime(track.track_time) }}</text>
            </view>
          </view>
        </view>
        <view class="empty-track" v-else>暂无物流轨迹信息</view>
      </view>
    </view>
    
    <view class="empty-state" v-else-if="!loading">
      <text class="empty-icon">📦</text>
      <text class="empty-text">商家暂未发货或暂无物流信息</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const shipment = ref(null);
const loading = ref(true);

const fetchLogistics = async (orderId) => {
  try {
    const res = await request({ url: `/logistics/${orderId}` });
    shipment.value = res;
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
};

const getStatusText = (status) => {
  const map = {
    'pending': '待揽收',
    'shipped': '已揽收',
    'in_transit': '运输中',
    'delivered': '派送中',
    'signed': '已签收'
  };
  return map[status] || status;
};

const formatTime = (timeStr) => {
  if (!timeStr) return '';
  const d = new Date(timeStr);
  return `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
};

onLoad((options) => {
  if (options.order_id) {
    fetchLogistics(options.order_id);
  } else {
    loading.value = false;
  }
});
</script>

<style>
.page-container {
  background-color: #F7F8FA;
  min-height: 100vh;
  position: relative;
}
.header-bg {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 200rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
}
.content {
  position: relative;
  z-index: 1;
  padding: 32rpx;
}
.shipment-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.04);
  margin-bottom: 24rpx;
}
.company-name { font-size: 32rpx; font-weight: bold; color: #333; margin-right: 16rpx; }
.tracking-no { font-size: 28rpx; color: #666; font-family: consolas; }
.status-tag { font-size: 24rpx; padding: 4rpx 12rpx; border-radius: 8rpx; background: #f5f5f5; color: #666; }
.status-tag.shipped, .status-tag.in_transit { color: #1677FF; background: rgba(22, 119, 255, 0.1); }
.status-tag.delivered { color: #FF8A00; background: rgba(255, 138, 0, 0.1); }
.status-tag.signed { color: #00B578; background: rgba(0, 181, 120, 0.1); }

.track-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.04);
}
.track-header {
  font-size: 30rpx;
  font-weight: bold;
  margin-bottom: 32rpx;
  padding-left: 16rpx;
  border-left: 6rpx solid #FF8A00;
}
.track-list {
  padding-left: 20rpx;
}
.track-item {
  position: relative;
  padding-bottom: 40rpx;
  padding-left: 40rpx;
}
.track-item:last-child { padding-bottom: 0; }
.track-item:last-child .track-line { display: none; }
.track-line {
  position: absolute;
  left: 0; top: 20rpx; bottom: -20rpx;
  width: 2rpx;
  background-color: #eee;
}
.track-dot {
  position: absolute;
  left: -8rpx; top: 12rpx;
  width: 16rpx; height: 16rpx;
  border-radius: 50%;
  background-color: #ccc;
}
.track-item.first-item .track-dot {
  background-color: #FF8A00;
  box-shadow: 0 0 0 6rpx rgba(255, 138, 0, 0.2);
}
.track-item.first-item .track-desc { color: #FF8A00; font-weight: 500; }
.track-item.first-item .track-time { color: #FF8A00; }

.track-desc {
  font-size: 28rpx;
  color: #333;
  display: block;
  margin-bottom: 8rpx;
}
.track-time {
  font-size: 24rpx;
  color: #999;
}

.empty-state {
  display: flex; flex-direction: column; align-items: center; padding-top: 200rpx; position: relative; z-index: 1;
}
.empty-icon { font-size: 80rpx; margin-bottom: 24rpx; }
.empty-text { font-size: 28rpx; color: #999; }
</style>