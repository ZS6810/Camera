<template>
  <view class="page-container">
    <view class="tabs-wrap">
      <view class="tabs">
        <view class="tab" :class="{ active: currentTab === 'all' }" @click="switchTab('all')">全部</view>
        <view class="tab" :class="{ active: currentTab === 'pending' }" @click="switchTab('pending')">待支付</view>
        <view class="tab" :class="{ active: currentTab === 'paid' }" @click="switchTab('paid')">已支付</view>
        <view class="tab" :class="{ active: currentTab === 'renting' }" @click="switchTab('renting')">租赁中</view>
        <view class="tab" :class="{ active: currentTab === 'completed' }" @click="switchTab('completed')">已归还</view>
      </view>
    </view>

    <scroll-view class="order-list" scroll-y>
      <view class="order-item" v-for="order in orders" :key="order.id" @click="goToOrderLogistics(order.id)">
        <view class="order-header">
          <text class="order-date">{{ order.start_date.split('T')[0] }} 至 {{ order.end_date.split('T')[0] }}</text>
          <text class="order-status" :class="order.status">{{ getStatusText(order.status) }}</text>
        </view>
        <view class="order-content">
          <image class="equip-img" :src="order.equipment_image" mode="aspectFill"></image>
          <view class="equip-info">
            <text class="equip-name">{{ order.equipment_name }}</text>
            <view class="equip-costs">
              <text class="cost-item">租金 ¥{{ order.total_rent }}</text>
              <text class="cost-item">押金 ¥{{ order.deposit }}</text>
            </view>
          </view>
        </view>
        <view class="order-footer">
          <view class="total-wrap">
            <text class="total-label">实付款:</text>
            <text class="price-symbol">¥</text>
            <text class="total-text">{{ order.total_amount }}</text>
          </view>
          <view class="action-btn" v-if="order.status === 'pending'" @click.stop="payOrder(order.id)">去支付</view>
          <view class="action-btn plain" v-else-if="order.status === 'shipping'" @click.stop="goToOrderLogistics(order.id)">查看物流</view>
          <view class="action-btn plain" v-else @click.stop="goToDetail(order.equipment_id)">再次租赁</view>
        </view>
      </view>
      
      <!-- 空状态 -->
      <view class="empty-state" v-if="orders.length === 0">
        <text class="empty-icon">📝</text>
        <text class="empty-text">暂无相关订单</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const currentTab = ref('all');
const orders = ref([]);

const fetchOrders = async () => {
  try {
    let user = uni.getStorageSync('user');
    if (!user) user = { id: 1 }; 

    const res = await request({ 
      url: `/orders/user/${user.id}?status=${currentTab.value}` 
    });
    orders.value = res;
  } catch (error) {
    console.error(error);
  }
};

const switchTab = (tab) => {
  currentTab.value = tab;
  fetchOrders();
};

const getStatusText = (status) => {
  const map = {
    'pending': '待支付',
    'paid': '待发货',
    'shipping': '发货中',
    'renting': '租赁中',
    'returning': '归还中',
    'completed': '已完成',
    'cancelled': '已取消'
  };
  return map[status] || status;
};

const payOrder = async (orderId) => {
  uni.showLoading({ title: '处理中...' });
  try {
    let user = uni.getStorageSync('user');
    if (!user) user = { id: 1 };

    await request({
      url: '/orders/pay',
      method: 'POST',
      data: { order_id: orderId, user_id: user.id }
    });
    uni.hideLoading();
    uni.showToast({ title: '支付成功', icon: 'success' });
    fetchOrders();
  } catch (error) {
    uni.hideLoading();
  }
};

const goToDetail = (equipId) => {
  uni.navigateTo({ url: `/pages/detail/detail?id=${equipId}` });
};

const goToOrderLogistics = (orderId) => {
  uni.navigateTo({ url: `/pages/logistics/index?order_id=${orderId}` });
};

onShow(() => {
  fetchOrders();
});
</script>

<style>
.page-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #F7F8FA;
}
.tabs-wrap {
  background-color: #fff;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.02);
  z-index: 10;
}
.tabs {
  display: flex;
  height: 88rpx;
  padding: 0 16rpx;
}
.tab {
  flex: 1;
  text-align: center;
  line-height: 88rpx;
  font-size: 28rpx;
  color: #666;
  position: relative;
  transition: color 0.2s;
}
.tab.active {
  color: #FF6B00;
  font-weight: 600;
}
.tab.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 32rpx;
  height: 6rpx;
  background-color: #FF6B00;
  border-radius: 4rpx;
}

.order-list {
  flex: 1;
  padding: 24rpx;
  box-sizing: border-box;
}
.order-item {
  background-color: #fff;
  border-radius: 24rpx;
  margin-bottom: 24rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.03);
}
.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
  padding-bottom: 20rpx;
  border-bottom: 1rpx dashed #eee;
}
.order-date {
  font-size: 26rpx;
  color: #666;
}
.order-status {
  font-size: 28rpx;
  font-weight: 600;
}
.order-status.pending { color: #FF5200; }
.order-status.paid { color: #00B578; }
.order-status.renting { color: #1677FF; }
.order-status.completed { color: #999; }

.order-content {
  display: flex;
  margin-bottom: 24rpx;
}
.equip-img {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  margin-right: 24rpx;
  background-color: #F5F5F5;
  flex-shrink: 0;
}
.equip-info {
  flex: 1;
  display: flex;
  flex-direction: column;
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
  margin-bottom: 12rpx;
}
.equip-costs {
  display: flex;
  flex-wrap: wrap;
}
.cost-item {
  font-size: 22rpx;
  color: #999;
  background-color: #F5F5F5;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
  margin-right: 12rpx;
  margin-bottom: 8rpx;
}

.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 24rpx;
  border-top: 1rpx solid #F5F5F5;
}
.total-wrap {
  display: flex;
  align-items: baseline;
}
.total-label {
  font-size: 26rpx;
  color: #666;
  margin-right: 8rpx;
}
.price-symbol {
  font-size: 24rpx;
  color: #333;
  font-weight: 600;
  margin-right: 2rpx;
}
.total-text {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}
.action-btn {
  padding: 12rpx 36rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  border-radius: 32rpx;
  font-size: 26rpx;
  font-weight: 500;
  box-shadow: 0 4rpx 12rpx rgba(255, 107, 0, 0.2);
  transition: transform 0.2s;
}
.action-btn:active {
  transform: scale(0.96);
}
.action-btn.plain {
  background: #fff;
  color: #333;
  border: 1rpx solid #E5E5E5;
  box-shadow: none;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 200rpx;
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
