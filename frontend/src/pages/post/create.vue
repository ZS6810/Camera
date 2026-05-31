<template>
  <view class="page-container">
    <!-- 头部栏 -->
    <view class="header">
      <view class="cancel-btn" @click="cancel">取消</view>
      <view class="publish-btn" @click="publish">发布</view>
    </view>

    <scroll-view scroll-y class="content-scroll">
      <!-- 媒体选择区 -->
      <view class="media-section">
        <view class="media-grid">
          <view class="media-item" v-for="(img, index) in mediaList" :key="index">
            <image :src="img.url" mode="aspectFill" class="media-img"></image>
            <view class="remove-btn" @click="removeMedia(index)">×</view>
          </view>
          <view class="media-item add-btn" @click="chooseImage" v-if="mediaList.length < 9">
            <text class="add-icon">+</text>
          </view>
        </view>
      </view>

      <!-- 标题和正文 -->
      <view class="text-section">
        <input class="title-input" v-model="form.title" placeholder="填写标题会有更多赞哦~" placeholder-style="color: #999; font-weight: 500;" maxlength="40" />
        <view class="divider"></view>
        <textarea class="content-input" v-model="form.content" placeholder="添加正文" placeholder-style="color: #999;" maxlength="-1" :auto-height="true"></textarea>
      </view>

      <!-- 话题和位置 -->
      <view class="options-section">
        <view class="option-item" @click="showTopicModal = true">
          <text class="option-icon">#</text>
          <text class="option-text" :class="{ 'has-value': form.topics.length > 0 }">
            {{ form.topics.length > 0 ? form.topics.join(' ') : '参与话题' }}
          </text>
          <text class="arrow">></text>
        </view>
        <view class="option-item">
          <text class="option-icon">📍</text>
          <input class="option-input" v-model="form.location_name" placeholder="添加地点" />
          <text class="arrow">></text>
        </view>
      </view>
    </scroll-view>

    <!-- 话题选择弹窗 -->
    <view class="topic-modal" v-if="showTopicModal">
      <view class="modal-mask" @click="showTopicModal = false"></view>
      <view class="modal-content">
        <view class="modal-header">
          <text>选择话题</text>
          <text class="close-btn" @click="showTopicModal = false">完成</text>
        </view>
        <view class="search-box">
          <input class="topic-search" v-model="topicKeyword" placeholder="搜索或创建新话题" @confirm="addTopic(topicKeyword)" />
          <view class="add-topic-btn" @click="addTopic(topicKeyword)">添加</view>
        </view>
        <view class="selected-topics">
          <view class="topic-tag" v-for="(t, idx) in form.topics" :key="idx">
            #{{ t }} <text class="tag-close" @click="removeTopic(idx)">×</text>
          </view>
        </view>
        <scroll-view scroll-y class="topic-list">
          <view class="topic-list-item" v-for="item in recommendedTopics" :key="item.id" @click="addTopic(item.name)">
            <text class="topic-name">#{{ item.name }}</text>
            <text class="topic-count">{{ item.use_count }}次参与</text>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { request } from '../../utils/api';

const form = ref({
  title: '',
  content: '',
  location_name: '',
  topics: []
});
const mediaList = ref([]);

const showTopicModal = ref(false);
const topicKeyword = ref('');
const recommendedTopics = ref([]);

// 加载推荐话题
const loadTopics = async () => {
  try {
    const res = await request({ url: '/topics' });
    recommendedTopics.value = res || [];
  } catch (error) {
    console.error(error);
  }
};

// 话题相关操作
const addTopic = (topic) => {
  if (!topic.trim()) return;
  if (!form.value.topics.includes(topic.trim())) {
    form.value.topics.push(topic.trim());
  }
  topicKeyword.value = '';
};
const removeTopic = (index) => {
  form.value.topics.splice(index, 1);
};

// 图片上传
const chooseImage = () => {
  uni.chooseImage({
    count: 9 - mediaList.value.length,
    success: (res) => {
      res.tempFilePaths.forEach(path => {
        uploadMedia(path);
      });
    }
  });
};

const uploadMedia = (filePath) => {
  uni.showLoading({ title: '上传中...' });
  uni.uploadFile({
    url: 'http://localhost:3000/api/upload',
    filePath: filePath,
    name: 'file',
    success: (res) => {
      uni.hideLoading();
      const data = JSON.parse(res.data);
      if (data.success) {
        mediaList.value.push({ url: data.data.url, type: 'image' });
        saveDraft();
      }
    },
    fail: () => {
      uni.hideLoading();
      uni.showToast({ title: '上传失败', icon: 'none' });
    }
  });
};

const removeMedia = (index) => {
  mediaList.value.splice(index, 1);
  saveDraft();
};

// 草稿功能
let draftTimer = null;
const saveDraft = async () => {
  const user = uni.getStorageSync('user');
  if (!user) return;
  
  const draftData = {
    form: form.value,
    mediaList: mediaList.value
  };
  
  try {
    await request({
      url: '/posts/draft',
      method: 'POST',
      data: { user_id: user.id, draft_data: draftData }
    });
  } catch (error) {
    console.error('草稿保存失败', error);
  }
};

const loadDraft = async () => {
  const user = uni.getStorageSync('user');
  if (!user) return;
  try {
    const res = await request({ url: `/posts/draft/${user.id}` });
    if (res) {
      form.value = res.form || form.value;
      mediaList.value = res.mediaList || [];
    }
  } catch (error) {
    console.error(error);
  }
};

// 监听变动自动保存草稿
watch(form, () => {
  if (draftTimer) clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    saveDraft();
  }, 2000);
}, { deep: true });

// 发布
const publish = async () => {
  if (!form.value.title || !form.value.content) {
    uni.showToast({ title: '标题和正文不能为空', icon: 'none' });
    return;
  }
  
  const user = uni.getStorageSync('user');
  if (!user) {
    uni.navigateTo({ url: '/pages/login/login' });
    return;
  }

  uni.showLoading({ title: '发布中...' });
  try {
    const res = await request({
      url: '/posts',
      method: 'POST',
      data: {
        user_id: user.id,
        title: form.value.title,
        content: form.value.content,
        location_name: form.value.location_name,
        media: mediaList.value,
        topics: form.value.topics
      }
    });
    uni.hideLoading();
    uni.showToast({ 
      title: res.status === 'published' ? '发布成功' : '发布成功，等待管理员审核', 
      icon: 'none', 
      duration: 2000 
    });
    setTimeout(() => {
      uni.navigateBack();
    }, 2000);
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: error.message || '发布失败', icon: 'none' });
  }
};

const cancel = () => {
  saveDraft();
  uni.navigateBack();
};

onMounted(() => {
  loadDraft();
  loadTopics();
});
</script>

<style>
.page-container {
  background-color: #fff;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 32rpx;
  border-bottom: 1rpx solid #eee;
}
.cancel-btn {
  font-size: 32rpx;
  color: #333;
}
.publish-btn {
  background-color: #FF2442;
  color: #fff;
  padding: 10rpx 32rpx;
  border-radius: 30rpx;
  font-size: 28rpx;
  font-weight: 500;
}

.content-scroll {
  flex: 1;
}

.media-section {
  padding: 32rpx;
}
.media-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.media-item {
  width: calc((100vw - 64rpx - 32rpx) / 3);
  height: calc((100vw - 64rpx - 32rpx) / 3);
  border-radius: 16rpx;
  position: relative;
  overflow: hidden;
}
.media-img {
  width: 100%;
  height: 100%;
}
.remove-btn {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  width: 40rpx;
  height: 40rpx;
  background: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
}
.add-btn {
  background-color: #F5F5F5;
  display: flex;
  align-items: center;
  justify-content: center;
}
.add-icon {
  font-size: 80rpx;
  color: #CCC;
}

.text-section {
  padding: 0 32rpx;
}
.title-input {
  font-size: 36rpx;
  font-weight: 600;
  padding: 24rpx 0;
  color: #333;
}
.divider {
  height: 1rpx;
  background-color: #eee;
  margin-bottom: 24rpx;
}
.content-input {
  width: 100%;
  font-size: 30rpx;
  line-height: 1.6;
  min-height: 200rpx;
  color: #333;
}

.options-section {
  padding: 0 32rpx;
  margin-top: 40rpx;
}
.option-item {
  display: flex;
  align-items: center;
  padding: 32rpx 0;
  border-top: 1rpx solid #eee;
}
.option-icon {
  font-size: 36rpx;
  margin-right: 16rpx;
  color: #333;
}
.option-text {
  flex: 1;
  font-size: 30rpx;
  color: #999;
}
.option-text.has-value {
  color: #333;
}
.option-input {
  flex: 1;
  font-size: 30rpx;
}
.arrow {
  color: #ccc;
  font-family: consolas;
}

/* Modal */
.topic-modal {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.modal-mask {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.5);
}
.modal-content {
  position: relative;
  background: #fff;
  height: 70vh;
  border-top-left-radius: 32rpx;
  border-top-right-radius: 32rpx;
  display: flex;
  flex-direction: column;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  padding: 32rpx;
  font-size: 32rpx;
  font-weight: 600;
  border-bottom: 1rpx solid #eee;
}
.close-btn { color: #FF2442; }
.search-box {
  padding: 24rpx 32rpx;
  display: flex;
  align-items: center;
}
.topic-search {
  flex: 1;
  background: #f5f5f5;
  height: 72rpx;
  border-radius: 36rpx;
  padding: 0 32rpx;
  font-size: 28rpx;
}
.add-topic-btn {
  margin-left: 24rpx;
  color: #FF2442;
  font-weight: 500;
}
.selected-topics {
  padding: 0 32rpx 20rpx;
  display: flex;
  flex-wrap: wrap;
}
.topic-tag {
  background: rgba(255, 36, 66, 0.1);
  color: #FF2442;
  padding: 8rpx 24rpx;
  border-radius: 30rpx;
  font-size: 26rpx;
  margin-right: 16rpx;
  margin-bottom: 16rpx;
}
.tag-close { margin-left: 8rpx; }
.topic-list { flex: 1; padding: 0 32rpx; }
.topic-list-item {
  padding: 32rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.topic-name { font-size: 30rpx; color: #333; font-weight: 500; }
.topic-count { font-size: 24rpx; color: #999; }
</style>
