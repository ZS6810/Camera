<template>
  <view class="page-container" v-if="equipment">
    <!-- 商品信息卡片 -->
    <view class="equip-card">
      <image class="equip-img" :src="equipment.image_url" mode="aspectFill"></image>
      <view class="equip-info">
        <text class="equip-name">{{ equipment.name }}</text>
        <view class="equip-tags">
          <text class="tag">免押金</text>
          <text class="tag">包邮</text>
        </view>
        <view class="equip-price-wrap">
          <text class="price-symbol">¥</text>
          <text class="price-num">{{ equipment.daily_price }}</text>
          <text class="price-unit">/天</text>
        </view>
      </view>
    </view>

    <!-- 日期选择卡片 -->
    <view class="form-card">
      <view class="form-item">
        <text class="label">起租日期</text>
        <picker mode="date" :start="today" :value="startDate" @change="onStartDateChange">
          <view class="picker-content">
            <text class="picker-text" :class="{ 'placeholder': !startDate }">{{ startDate || '请选择起租日期' }}</text>
            <text class="arrow">></text>
          </view>
        </picker>
      </view>
      <view class="form-item">
        <text class="label">归还日期</text>
        <picker mode="date" :start="startDate || today" :value="endDate" @change="onEndDateChange">
          <view class="picker-content">
            <text class="picker-text" :class="{ 'placeholder': !endDate }">{{ endDate || '请选择归还日期' }}</text>
            <text class="arrow">></text>
          </view>
        </picker>
      </view>
    </view>

    <!-- 收货信息卡片 -->
    <view class="form-card">
      <view class="form-item input-item">
        <text class="label">收货人姓名</text>
        <input class="input-box" type="text" v-model="receiverName" placeholder="请输入真实姓名" placeholder-class="placeholder" />
      </view>
      <view class="form-item input-item">
        <text class="label">联系电话</text>
        <input class="input-box" type="number" v-model="receiverPhone" placeholder="请输入手机号码" maxlength="11" placeholder-class="placeholder" />
      </view>
      <view class="form-item input-item">
        <text class="label">收货地址</text>
        <input class="input-box" type="text" v-model="receiverAddress" placeholder="请输入详细收货地址" placeholder-class="placeholder" />
      </view>
    </view>

    <!-- 优惠券选择卡片 -->
    <view class="form-card" v-if="coupons.length > 0">
      <view class="form-item">
        <text class="label">平台优惠券</text>
        <picker mode="selector" :range="couponRange" @change="onCouponChange">
          <view class="picker-content">
            <text class="picker-text" :class="{ 'highlight': selectedCouponId }">{{ getCouponLabel }}</text>
            <text class="arrow">></text>
          </view>
        </picker>
      </view>
    </view>

    <!-- 费用明细卡片 -->
    <view class="summary-card" v-if="days > 0">
      <view class="summary-header">费用明细</view>
      <view class="summary-item">
        <text class="summary-label">租赁天数</text>
        <text class="summary-val">{{ days }}天</text>
      </view>
      <view class="summary-item">
        <text class="summary-label">设备日租金</text>
        <text class="summary-val">¥{{ equipment.daily_price }}</text>
      </view>
      <view class="summary-item">
        <text class="summary-label">总租金</text>
        <text class="summary-val">¥{{ totalRent }}</text>
      </view>
      <view class="summary-item" v-if="discountAmount > 0">
        <text class="summary-label">优惠抵扣</text>
        <text class="summary-val discount-val">-¥{{ discountAmount }}</text>
      </view>
      <view class="summary-item">
        <text class="summary-label">设备押金</text>
        <text class="summary-val">¥{{ equipment.deposit }}</text>
      </view>
      <view class="summary-total">
        <text class="total-label">合计</text>
        <view class="total-val-wrap">
          <text class="price-symbol">¥</text>
          <text class="total-val">{{ totalAmount }}</text>
        </view>
      </view>
    </view>

    <!-- 底部支付栏 -->
    <view class="bottom-bar">
      <view class="total-info">
        <text class="total-desc">实付款</text>
        <view class="total-price-wrap">
          <text class="price-symbol">¥</text>
          <text class="total-price">{{ days > 0 ? totalAmount : '0.00' }}</text>
        </view>
      </view>
      <view class="pay-btn" :class="{ disabled: days <= 0 }" @click="handlePay">
        <text>确认支付</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const equipment = ref(null);
const startDate = ref('');
const endDate = ref('');
const receiverName = ref('');
const receiverPhone = ref('');
const receiverAddress = ref('');
const coupons = ref([]);
const selectedCouponId = ref(null);

const today = new Date().toISOString().split('T')[0];

const fetchDetail = async (id) => {
  try {
    const res = await request({ url: `/equipments/${id}` });
    equipment.value = res;
  } catch (error) {
    console.error(error);
  }
};

const fetchAvailableCoupons = async () => {
  const user = uni.getStorageSync('user');
  if (!user || !equipment.value) return;
  try {
    const res = await request({ 
      url: `/coupons/my?user_id=${user.id}&amount=${totalRent.value}&category=${equipment.value.category}&equipment_id=${equipment.value.id}` 
    });
    coupons.value = res || [];
    // 默认选择最优惠的券
    if (coupons.value.length > 0) {
      selectedCouponId.value = coupons.value[0].user_coupon_id;
    } else {
      selectedCouponId.value = null;
    }
  } catch (error) {
    console.error(error);
  }
};

const onStartDateChange = (e) => {
  startDate.value = e.detail.value;
  if (endDate.value && new Date(startDate.value) > new Date(endDate.value)) {
    endDate.value = '';
  }
  fetchAvailableCoupons();
};

const onEndDateChange = (e) => {
  endDate.value = e.detail.value;
  fetchAvailableCoupons();
};

const onCouponChange = (e) => {
  const idx = parseInt(e.detail.value);
  if (idx === coupons.value.length) {
    selectedCouponId.value = null; // 不使用优惠券
  } else {
    selectedCouponId.value = coupons.value[idx].user_coupon_id;
  }
};

const days = computed(() => {
  if (!startDate.value || !endDate.value) return 0;
  const start = new Date(startDate.value);
  const end = new Date(endDate.value);
  const diff = Math.abs(end - start);
  return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
});

const totalRent = computed(() => {
  if (!equipment.value || days.value <= 0) return 0;
  return (parseFloat(equipment.value.daily_price) * days.value).toFixed(2);
});

const discountAmount = computed(() => {
  if (!selectedCouponId.value) return 0;
  const coupon = coupons.value.find(c => c.user_coupon_id === selectedCouponId.value);
  if (!coupon) return 0;
  
  let discount = 0;
  if (coupon.type === 'full_reduction') {
    discount = parseFloat(coupon.face_value);
  } else if (coupon.type === 'discount') {
    discount = parseFloat(totalRent.value) * (1 - parseFloat(coupon.face_value) / 100);
  }
  return discount > parseFloat(totalRent.value) ? parseFloat(totalRent.value) : discount;
});

const totalAmount = computed(() => {
  if (!equipment.value || days.value <= 0) return 0;
  return (parseFloat(totalRent.value) + parseFloat(equipment.value.deposit) - discountAmount.value).toFixed(2);
});

const couponRange = computed(() => {
  const range = coupons.value.map(c => {
    const prefix = c.type === 'full_reduction' ? `减¥${c.face_value}` : `${c.face_value/10}折`;
    return `${c.name} (${prefix})`;
  });
  range.push('不使用优惠券');
  return range;
});

const getCouponLabel = computed(() => {
  if (!selectedCouponId.value) return '不使用优惠券';
  const coupon = coupons.value.find(c => c.user_coupon_id === selectedCouponId.value);
  if (!coupon) return '不使用优惠券';
  return coupon.type === 'full_reduction' ? `-¥${coupon.face_value}` : `打${coupon.face_value/10}折`;
});

const handlePay = async () => {
  if (days.value <= 0) {
    uni.showToast({ title: '请选择完整的租赁日期', icon: 'none' });
    return;
  }
  if (!receiverName.value || !receiverPhone.value || !receiverAddress.value) {
    uni.showToast({ title: '请填写完整的收货信息', icon: 'none' });
    return;
  }
  
  uni.showLoading({ title: '正在处理...' });
  try {
    let user = uni.getStorageSync('user');
    if (!user) user = { id: 1 }; 

    const orderRes = await request({
      url: '/orders',
      method: 'POST',
      data: {
        user_id: user.id,
        equipment_id: equipment.value.id,
        start_date: startDate.value,
        end_date: endDate.value,
        user_coupon_id: selectedCouponId.value,
        receiver_name: receiverName.value,
        receiver_phone: receiverPhone.value,
        receiver_address: receiverAddress.value
      }
    });

    await request({
      url: '/orders/pay',
      method: 'POST',
      data: {
        order_id: orderRes.order_id,
        user_id: user.id
      }
    });

    uni.hideLoading();
    uni.showToast({ title: '支付成功', icon: 'success' });
    
    setTimeout(() => {
      uni.switchTab({ url: '/pages/order/order' });
    }, 1500);

  } catch (error) {
    uni.hideLoading();
    console.error('支付失败', error);
  }
};

onLoad((options) => {
  if (options.id) {
    fetchDetail(options.id);
  }
});
</script>

<style>
.page-container {
  padding: 24rpx;
  background-color: #F7F8FA;
  min-height: 100vh;
  padding-bottom: 160rpx;
}

.equip-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  display: flex;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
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
  font-weight: 600; 
  color: #333;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.equip-tags {
  display: flex;
  margin-top: 12rpx;
}
.tag {
  font-size: 20rpx;
  color: #FF6B00;
  background-color: rgba(255, 107, 0, 0.08);
  padding: 4rpx 10rpx;
  border-radius: 6rpx;
  margin-right: 12rpx;
}
.equip-price-wrap { 
  margin-top: auto;
  color: #FF5200; 
  display: flex;
  align-items: baseline;
}
.price-symbol { font-size: 24rpx; margin-right: 4rpx; }
.price-num { font-size: 36rpx; font-weight: bold; }
.price-unit { font-size: 24rpx; color: #999; margin-left: 4rpx; }

.form-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 0 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
}
.form-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 36rpx 0;
  border-bottom: 1rpx solid #F5F5F5;
}
.form-item:last-child { border-bottom: none; }
.label { font-size: 30rpx; color: #333; font-weight: 500; min-width: 160rpx; }
.input-item { justify-content: flex-start; }
.input-box {
  flex: 1;
  font-size: 30rpx;
  color: #333;
  text-align: right;
}
.picker-content {
  display: flex;
  align-items: center;
}
.picker-text { font-size: 30rpx; color: #333; }
.picker-text.placeholder { color: #999; }
.picker-text.highlight { color: #FF2442; font-weight: 500; }
.arrow { color: #ccc; font-family: consolas; font-size: 32rpx; margin-left: 12rpx; }

.summary-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
}
.summary-header {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 24rpx;
}
.summary-item {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  font-size: 28rpx;
}
.summary-label { color: #666; }
.summary-val { color: #333; }
.discount-val { color: #FF2442; }

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 24rpx;
  margin-top: 16rpx;
  border-top: 1rpx dashed #EEE;
}
.total-label { font-size: 30rpx; font-weight: 600; color: #333; }
.total-val-wrap { color: #FF5200; display: flex; align-items: baseline; }
.total-val-wrap .price-symbol { font-size: 26rpx; font-weight: 600; }
.total-val-wrap .total-val { font-size: 40rpx; font-weight: bold; }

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
.total-info {
  flex: 1;
  display: flex;
  align-items: baseline;
}
.total-desc {
  font-size: 28rpx;
  color: #333;
  margin-right: 12rpx;
}
.total-price-wrap {
  color: #FF5200;
  display: flex;
  align-items: baseline;
}
.total-price-wrap .price-symbol { font-size: 28rpx; font-weight: 600; }
.total-price-wrap .total-price { font-size: 48rpx; font-weight: bold; margin-left: 4rpx; }

.pay-btn {
  width: 260rpx;
  height: 88rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 600;
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 0, 0.2);
  transition: transform 0.2s;
}
.pay-btn:active { transform: scale(0.98); }
.pay-btn.disabled { background: #ccc; box-shadow: none; }
</style>
