<template>
  <view class="page-container">
    <view class="header">
      <view class="tabs">
        <text class="tab" :class="{ active: currentTab === 'center' }" @click="switchTab('center')">领券中心</text>
        <text class="tab" :class="{ active: currentTab === 'my' }" @click="switchTab('my')">我的优惠券</text>
      </view>
    </view>

    <scroll-view scroll-y class="coupon-list">
      <!-- 领券中心 -->
      <template v-if="currentTab === 'center'">
        <view class="coupon-card" v-for="item in templates" :key="item.id">
          <view class="coupon-left">
            <view class="price-wrap">
              <text class="symbol" v-if="item.type === 'full_reduction'">¥</text>
              <text class="amount">{{ item.type === 'full_reduction' ? item.face_value : item.face_value / 10 }}</text>
              <text class="unit" v-if="item.type === 'discount'">折</text>
            </view>
            <text class="condition">满{{ item.min_amount }}元可用</text>
          </view>
          <view class="coupon-main">
            <text class="name">{{ item.name }}</text>
            <text class="desc">{{ getCategoryText(item.applicable_category) }}</text>
            <view class="progress-bar">
              <view class="progress-inner" :style="{ width: (item.issued_count / item.total_count * 100) + '%' }"></view>
            </view>
            <text class="progress-text">已抢 {{ Math.floor(item.issued_count / item.total_count * 100) }}%</text>
          </view>
          <view class="coupon-right">
            <view class="btn claim-btn" :class="{ disabled: item.issued_count >= item.total_count }" @click="claimCoupon(item.id)">
              {{ item.issued_count >= item.total_count ? '已抢光' : '立即领取' }}
            </view>
          </view>
        </view>
      </template>

      <!-- 我的优惠券 -->
      <template v-else>
        <view class="coupon-card my-coupon" v-for="item in myCoupons" :key="item.user_coupon_id">
          <view class="coupon-left">
            <view class="price-wrap">
              <text class="symbol" v-if="item.type === 'full_reduction'">¥</text>
              <text class="amount">{{ item.type === 'full_reduction' ? item.face_value : item.face_value / 10 }}</text>
              <text class="unit" v-if="item.type === 'discount'">折</text>
            </view>
            <text class="condition">满{{ item.min_amount }}元可用</text>
          </view>
          <view class="coupon-main">
            <text class="name">{{ item.name }}</text>
            <text class="desc">{{ getCategoryText(item.applicable_category) }}</text>
            <text class="time">有效期至: {{ formatDate(item.end_time) }}</text>
          </view>
          <view class="coupon-right">
            <view class="btn use-btn" @click="goToUse">去使用</view>
          </view>
        </view>
      </template>
      
      <view class="empty-state" v-if="(currentTab === 'center' && templates.length === 0) || (currentTab === 'my' && myCoupons.length === 0)">
        <text class="empty-icon">🎫</text>
        <text class="empty-text">暂无优惠券</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const currentTab = ref('center');
const templates = ref([]);
const myCoupons = ref([]);

const switchTab = (tab) => {
  currentTab.value = tab;
  if (tab === 'center') fetchTemplates();
  else fetchMyCoupons();
};

const fetchTemplates = async () => {
  try {
    const res = await request({ url: '/coupons/templates' });
    templates.value = res || [];
  } catch (error) {
    console.error(error);
  }
};

const fetchMyCoupons = async () => {
  const user = uni.getStorageSync('user');
  if (!user) return;
  try {
    const res = await request({ url: `/coupons/my?user_id=${user.id}` });
    myCoupons.value = res || [];
  } catch (error) {
    console.error(error);
  }
};

const claimCoupon = async (templateId) => {
  const user = uni.getStorageSync('user');
  if (!user) {
    uni.navigateTo({ url: '/pages/login/login' });
    return;
  }
  uni.showLoading({ title: '领取中...' });
  try {
    await request({
      url: '/coupons/claim',
      method: 'POST',
      data: { user_id: user.id, template_id: templateId }
    });
    uni.hideLoading();
    uni.showToast({ title: '领取成功', icon: 'success' });
    fetchTemplates();
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: error.message || '领取失败', icon: 'none' });
  }
};

const goToUse = () => {
  uni.navigateTo({ url: '/pages/category/category' });
};

const getCategoryText = (cat) => {
  const map = { 'all': '全品类通用', 'camera': '仅限相机', 'lens': '仅限镜头', 'accessory': '仅限配件', 'drone': '仅限无人机', 'lighting': '仅限灯光' };
  return map[cat] || cat;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return dateStr.split('T')[0];
};

onShow(() => {
  if (currentTab.value === 'center') fetchTemplates();
  else fetchMyCoupons();
});
</script>

<style>
.page-container {
  background-color: #F7F8FA;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.header {
  background-color: #fff;
  padding: calc(20rpx + env(safe-area-inset-top)) 0 20rpx;
  display: flex;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.02);
  z-index: 10;
}
.tabs { display: flex; gap: 60rpx; }
.tab { font-size: 30rpx; color: #666; font-weight: 500; padding-bottom: 12rpx; position: relative; }
.tab.active { color: #FF2442; font-weight: bold; }
.tab.active::after {
  content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
  width: 32rpx; height: 6rpx; background: #FF2442; border-radius: 4rpx;
}

.coupon-list {
  flex: 1;
  padding: 24rpx;
  box-sizing: border-box;
}
.coupon-card {
  display: flex;
  background: #fff;
  border-radius: 20rpx;
  margin-bottom: 24rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.04);
  position: relative;
}
.coupon-card::before, .coupon-card::after {
  content: ''; position: absolute; width: 24rpx; height: 24rpx;
  background-color: #F7F8FA; border-radius: 50%; top: 50%; transform: translateY(-50%);
}
.coupon-card::before { left: -12rpx; }
.coupon-card::after { right: 188rpx; } /* 分界线位置 */

.coupon-left {
  width: 200rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30rpx 10rpx;
}
.my-coupon .coupon-left { background: linear-gradient(135deg, #FF5200, #FF2442); }
.price-wrap { display: flex; align-items: baseline; }
.symbol, .unit { font-size: 28rpx; font-weight: bold; }
.amount { font-size: 56rpx; font-weight: bold; margin: 0 4rpx; }
.condition { font-size: 22rpx; opacity: 0.9; margin-top: 8rpx; }

.coupon-main {
  flex: 1;
  padding: 24rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.name { font-size: 30rpx; font-weight: bold; color: #333; margin-bottom: 12rpx; }
.desc, .time { font-size: 24rpx; color: #999; margin-bottom: 16rpx; }
.progress-bar { width: 100%; height: 10rpx; background: #eee; border-radius: 6rpx; margin-bottom: 8rpx; overflow: hidden; }
.progress-inner { height: 100%; background: #FF8A00; }
.progress-text { font-size: 20rpx; color: #FF8A00; }

.coupon-right {
  width: 180rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-left: 2rpx dashed #eee;
}
.btn {
  padding: 12rpx 28rpx;
  border-radius: 30rpx;
  font-size: 24rpx;
  font-weight: 500;
}
.claim-btn { background: #FF8A00; color: #fff; }
.claim-btn.disabled { background: #ccc; }
.use-btn { border: 2rpx solid #FF2442; color: #FF2442; }

.empty-state {
  display: flex; flex-direction: column; align-items: center; padding-top: 200rpx;
}
.empty-icon { font-size: 80rpx; margin-bottom: 24rpx; }
.empty-text { font-size: 28rpx; color: #999; }
</style>