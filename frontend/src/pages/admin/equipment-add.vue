<template>
  <view class="container">
    <view class="form-card">
      <view class="form-item">
        <text class="label">设备名称 <text class="required">*</text></text>
        <input class="input" v-model="form.name" placeholder="例如：Sony A7M4" />
      </view>

      <view class="form-item">
        <text class="label">分类 <text class="required">*</text></text>
        <picker class="picker" mode="selector" :range="categories" range-key="label" @change="onCategoryChange">
          <view class="picker-text">{{ selectedCategoryLabel || '请选择分类' }}</view>
        </picker>
      </view>

      <view class="form-item">
        <text class="label">日租金(元) <text class="required">*</text></text>
        <input class="input" type="digit" v-model="form.daily_price" placeholder="0.00" />
      </view>

      <view class="form-item">
        <text class="label">押金(元) <text class="required">*</text></text>
        <input class="input" type="digit" v-model="form.deposit" placeholder="0.00" />
      </view>

      <view class="form-item">
        <text class="label">库存数量 <text class="required">*</text></text>
        <input class="input" type="number" v-model="form.stock" placeholder="0" />
      </view>

      <view class="form-item upload-item">
        <text class="label">设备图片</text>
        <view class="upload-box" @click="chooseImage">
          <image v-if="form.image_url" :src="form.image_url" mode="aspectFill" class="uploaded-img"></image>
          <view v-else class="upload-placeholder">
            <text class="plus-icon">+</text>
            <text class="upload-text">点击上传</text>
          </view>
        </view>
      </view>

      <view class="form-item desc-item">
        <text class="label">设备参数介绍</text>
        <textarea class="textarea" v-model="form.description" placeholder="请输入设备详细参数和租赁说明..." />
      </view>
    </view>

    <view class="submit-btn" @click="submitForm">
      <text>确认上架</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { request } from '../../utils/api';

const categories = [
  { label: '相机', value: 'camera' },
  { label: '镜头', value: 'lens' },
  { label: '配件', value: 'accessory' }
];

const form = ref({
  name: '',
  category: '',
  daily_price: '',
  deposit: '',
  stock: '',
  image_url: '',
  description: ''
});

const selectedCategoryLabel = computed(() => {
  const cat = categories.find(c => c.value === form.value.category);
  return cat ? cat.label : '';
});

const onCategoryChange = (e) => {
  const idx = e.detail.value;
  form.value.category = categories[idx].value;
};

const chooseImage = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      const tempFilePath = res.tempFilePaths[0];
      uploadImage(tempFilePath);
    }
  });
};

const uploadImage = (filePath) => {
  uni.showLoading({ title: '上传中...' });
  uni.uploadFile({
    url: 'http://localhost:3000/api/upload',
    filePath: filePath,
    name: 'file',
    success: (uploadFileRes) => {
      uni.hideLoading();
      try {
        const data = JSON.parse(uploadFileRes.data);
        if (data.success) {
          form.value.image_url = data.data.url;
          uni.showToast({ title: '上传成功', icon: 'success' });
        } else {
          uni.showToast({ title: data.message || '上传失败', icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: '解析响应失败', icon: 'none' });
      }
    },
    fail: (err) => {
      uni.hideLoading();
      uni.showToast({ title: '上传请求失败', icon: 'none' });
      console.error('上传失败:', err);
    }
  });
};

const submitForm = async () => {
  const { name, category, daily_price, deposit, stock } = form.value;
  if (!name || !category || !daily_price || !deposit || !stock) {
    uni.showToast({ title: '请填写完整的必填信息', icon: 'none' });
    return;
  }

  uni.showLoading({ title: '提交中' });
  try {
    await request({
      url: '/equipments',
      method: 'POST',
      data: form.value
    });
    uni.hideLoading();
    uni.showToast({ title: '上架成功', icon: 'success' });
    setTimeout(() => {
      uni.navigateBack();
    }, 1500);
  } catch (error) {
    uni.hideLoading();
    console.error(error);
  }
};
</script>

<style>
.container {
  padding: 32rpx;
  background-color: #F7F8FA;
  min-height: 100vh;
}
.form-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 16rpx 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.03);
}
.form-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 36rpx 0;
  border-bottom: 1rpx solid #F5F5F5;
}
.desc-item {
  flex-direction: column;
  align-items: flex-start;
  border-bottom: none;
}
.label {
  font-size: 30rpx;
  color: #333;
  width: 220rpx;
  font-weight: 500;
}
.required {
  color: #FF5200;
}
.input {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
  color: #333;
}
.picker {
  flex: 1;
}
.picker-text {
  text-align: right;
  font-size: 28rpx;
  color: #333;
}

.upload-item {
  flex-direction: column;
  align-items: flex-start;
}
.upload-box {
  margin-top: 24rpx;
  width: 220rpx;
  height: 220rpx;
  background-color: #F7F8FA;
  border: 2rpx dashed #E5E5E5;
  border-radius: 16rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  transition: background-color 0.2s;
}
.upload-box:active {
  background-color: #F0F0F0;
}
.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #999;
}
.plus-icon {
  font-size: 64rpx;
  font-weight: 300;
  line-height: 1;
  margin-bottom: 12rpx;
}
.upload-text {
  font-size: 24rpx;
}
.uploaded-img {
  width: 100%;
  height: 100%;
}

.textarea {
  width: 100%;
  height: 240rpx;
  margin-top: 24rpx;
  background-color: #F7F8FA;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.submit-btn {
  margin-top: 60rpx;
  background: linear-gradient(135deg, #FF8A00, #FF5200);
  color: #fff;
  height: 96rpx;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 600;
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 0, 0.2);
  transition: transform 0.2s;
}
.submit-btn:active {
  transform: scale(0.98);
}
</style>
