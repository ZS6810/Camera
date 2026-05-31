<template>
  <view class="page-container">
    <view class="header">
      <view class="tabs">
        <text class="tab" :class="{ active: postType === 'normal' }" @click="switchType('normal')">动态</text>
        <text class="tab" :class="{ active: postType === 'travel' }" @click="switchType('travel')">旅游攻略</text>
        <text class="tab" :class="{ active: postType === 'photography' }" @click="switchType('photography')">拍摄攻略</text>
      </view>
    </view>

    <scroll-view scroll-y class="feed-scroll" @scrolltolower="loadMore" refresher-enabled @refresherrefresh="onRefresh" :refresher-triggered="isRefreshing">
      <view class="waterfall">
        <view class="column">
          <view class="post-card" v-for="item in leftList" :key="item.id" @click="goToDetail(item.id)">
            <view class="cover-wrapper">
              <image class="cover-img" :src="item.cover_image || defaultCover" mode="widthFix"></image>
              <view class="type-badge" v-if="item.post_type !== 'normal'">
                {{ item.post_type === 'travel' ? '🗺️ 路线' : '📷 技巧' }}
              </view>
            </view>
            <view class="post-info">
              <text class="post-title">
                <text v-if="item.is_official === 1" class="official-tag">官方</text>
                {{ item.title }}
              </text>
              <view class="post-bottom">
                <view class="author">
                  <image class="avatar" :src="item.author_avatar || defaultAvatar" mode="aspectFill"></image>
                  <text class="nickname">{{ item.author_name }}</text>
                </view>
                <view class="like-wrap" @click.stop="toggleLike(item)">
                  <text class="like-icon" :class="{ liked: item.isLiked }">♥</text>
                  <text class="like-count">{{ item.like_count }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
        <view class="column">
          <view class="post-card" v-for="item in rightList" :key="item.id" @click="goToDetail(item.id)">
            <view class="cover-wrapper">
              <image class="cover-img" :src="item.cover_image || defaultCover" mode="widthFix"></image>
              <view class="type-badge" v-if="item.post_type !== 'normal'">
                {{ item.post_type === 'travel' ? '🗺️ 路线' : '📷 技巧' }}
              </view>
            </view>
            <view class="post-info">
              <text class="post-title">
                <text v-if="item.is_official === 1" class="official-tag">官方</text>
                {{ item.title }}
              </text>
              <view class="post-bottom">
                <view class="author">
                  <image class="avatar" :src="item.author_avatar || defaultAvatar" mode="aspectFill"></image>
                  <text class="nickname">{{ item.author_name }}</text>
                </view>
                <view class="like-wrap" @click.stop="toggleLike(item)">
                  <text class="like-icon" :class="{ liked: item.isLiked }">♥</text>
                  <text class="like-count">{{ item.like_count }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
      <view class="loading-text">{{ loading ? '加载中...' : '没有更多了' }}</view>
    </scroll-view>

    <!-- 悬浮发布按钮 -->
    <view class="publish-btn" @click="goToPublish">
      <text class="plus-icon">+</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const defaultAvatar = 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80';
const defaultCover = 'https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?auto=format&fit=crop&w=400&q=80';

const posts = ref([]);
const leftList = ref([]);
const rightList = ref([]);
const page = ref(1);
const loading = ref(false);
const isRefreshing = ref(false);
const postType = ref('normal');

const fetchPosts = async (isLoadMore = false) => {
  if (loading.value) return;
  loading.value = true;
  
  try {
    const res = await request({ url: `/posts?post_type=${postType.value}&page=${page.value}&limit=10` });
    if (isLoadMore) {
      posts.value = [...posts.value, ...res];
    } else {
      posts.value = res;
    }
    distributePosts();
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
    isRefreshing.value = false;
  }
};

const switchType = (type) => {
  postType.value = type;
  page.value = 1;
  posts.value = [];
  leftList.value = [];
  rightList.value = [];
  fetchPosts();
};

const distributePosts = () => {
  leftList.value = [];
  rightList.value = [];
  posts.value.forEach((item, index) => {
    if (index % 2 === 0) leftList.value.push(item);
    else rightList.value.push(item);
  });
};

const onRefresh = () => {
  isRefreshing.value = true;
  page.value = 1;
  fetchPosts();
};

const loadMore = () => {
  page.value++;
  fetchPosts(true);
};

const toggleLike = async (item) => {
  const user = uni.getStorageSync('user');
  if (!user) {
    uni.navigateTo({ url: '/pages/login/login' });
    return;
  }
  try {
    const res = await request({
      url: `/posts/${item.id}/like`,
      method: 'POST',
      data: { user_id: user.id }
    });
    if (res.action === 'liked') {
      item.like_count++;
      item.isLiked = true;
    } else {
      item.like_count--;
      item.isLiked = false;
    }
  } catch (error) {
    console.error(error);
  }
};

const goToDetail = (id) => {
  uni.navigateTo({ url: `/pages/post/detail?id=${id}` });
};

const goToPublish = () => {
  const user = uni.getStorageSync('user');
  if (!user) {
    uni.navigateTo({ url: '/pages/login/login' });
    return;
  }
  uni.navigateTo({ url: '/pages/post/create' });
};

onShow(() => {
  page.value = 1;
  fetchPosts();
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
.tabs {
  display: flex;
  gap: 40rpx;
}
.tab {
  font-size: 32rpx;
  color: #999;
  font-weight: 500;
  transition: all 0.2s;
}
.tab.active {
  color: #333;
  font-size: 36rpx;
  font-weight: 600;
  position: relative;
}
.tab.active::after {
  content: '';
  position: absolute;
  bottom: -10rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 24rpx;
  height: 6rpx;
  background-color: #FF2442;
  border-radius: 4rpx;
}

.feed-scroll {
  flex: 1;
  padding: 16rpx;
  box-sizing: border-box;
}
.waterfall {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.column {
  width: 48%;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.post-card {
  background-color: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.03);
  break-inside: avoid;
}
.cover-wrapper {
  position: relative;
  width: 100%;
}
.cover-img {
  width: 100%;
  background-color: #f0f0f0;
  display: block;
}
.type-badge {
  position: absolute;
  top: 16rpx;
  left: 16rpx;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  font-size: 20rpx;
  padding: 6rpx 14rpx;
  border-radius: 20rpx;
  backdrop-filter: blur(4px);
}
.post-info {
  padding: 16rpx;
}
.post-title {
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-bottom: 16rpx;
}
.official-tag {
  background: linear-gradient(135deg, #FF2442, #FF5200);
  color: #fff;
  font-size: 20rpx;
  padding: 2rpx 10rpx;
  border-radius: 6rpx;
  margin-right: 8rpx;
  font-weight: normal;
  vertical-align: middle;
}
.post-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.author {
  display: flex;
  align-items: center;
}
.avatar {
  width: 40rpx;
  height: 40rpx;
  border-radius: 20rpx;
  margin-right: 8rpx;
}
.nickname {
  font-size: 22rpx;
  color: #666;
  max-width: 120rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.like-wrap {
  display: flex;
  align-items: center;
}
.like-icon {
  font-size: 24rpx;
  color: #999;
  margin-right: 4rpx;
}
.like-icon.liked {
  color: #FF2442;
}
.like-count {
  font-size: 22rpx;
  color: #999;
}

.loading-text {
  text-align: center;
  font-size: 24rpx;
  color: #999;
  padding: 30rpx 0;
}

.publish-btn {
  position: fixed;
  bottom: 160rpx;
  right: 40rpx;
  width: 100rpx;
  height: 100rpx;
  background: linear-gradient(135deg, #FF2442, #FF5200);
  border-radius: 50rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(255, 36, 66, 0.4);
  z-index: 100;
}
.plus-icon {
  color: #fff;
  font-size: 60rpx;
  font-weight: 300;
  line-height: 1;
  margin-top: -6rpx;
}
</style>