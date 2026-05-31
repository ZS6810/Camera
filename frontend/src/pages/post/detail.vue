<template>
  <view class="page-container" v-if="post">
    <scroll-view scroll-y class="content-scroll">
      <!-- 轮播图 -->
      <swiper class="media-swiper" indicator-dots autoplay circular v-if="post.media && post.media.length > 0">
        <swiper-item v-for="(media, index) in post.media" :key="index">
          <image class="media-img" :src="media.media_url" mode="aspectFit"></image>
        </swiper-item>
      </swiper>

      <!-- 帖子内容 -->
      <view class="post-content">
        <text class="post-title">
          <text v-if="post.is_official === 1" class="official-tag">官方</text>
          {{ post.title }}
        </text>
        <text class="post-text">{{ post.content }}</text>
        
        <view class="tags-wrap">
          <view class="topic-tag" v-for="topic in post.topics" :key="topic.id">
            #{{ topic.name }}
          </view>
        </view>
        
        <view class="location" v-if="post.location_name">
          <text class="loc-icon">📍</text>
          <text class="loc-text">{{ post.location_name }}</text>
        </view>
        
        <view class="post-meta">
          <text class="publish-time">{{ formatDate(post.created_at) }}</text>
          <text class="view-count">{{ post.view_count }} 次浏览</text>
        </view>
      </view>
    </scroll-view>

    <!-- 底部互动栏 -->
    <view class="bottom-bar">
      <view class="author-info">
        <image class="avatar" :src="post.author_avatar || defaultAvatar" mode="aspectFill"></image>
        <view class="author-detail">
          <text class="nickname">{{ post.author_name }}</text>
          <text class="tier-tag" v-if="post.user_tier === 'official'">官方账号</text>
        </view>
      </view>
      
      <view class="interaction-wrap">
        <view class="action-item" @click="toggleLike">
          <text class="action-icon" :class="{ active: isLiked }">♥</text>
          <text class="action-count">{{ post.like_count || '赞' }}</text>
        </view>
        <view class="action-item">
          <text class="action-icon">⭐</text>
          <text class="action-count">{{ post.collect_count || '收藏' }}</text>
        </view>
        <view class="action-item">
          <text class="action-icon">💬</text>
          <text class="action-count">{{ post.comment_count || '评论' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { request } from '../../utils/api';

const defaultAvatar = 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80';
const post = ref(null);
const isLiked = ref(false);

const fetchDetail = async (id) => {
  try {
    const res = await request({ url: `/posts/${id}` });
    post.value = res;
    // TODO: 检查当前用户是否已点赞
  } catch (error) {
    console.error(error);
  }
};

const toggleLike = async () => {
  const user = uni.getStorageSync('user');
  if (!user) {
    uni.navigateTo({ url: '/pages/login/login' });
    return;
  }
  try {
    const res = await request({
      url: `/posts/${post.value.id}/like`,
      method: 'POST',
      data: { user_id: user.id }
    });
    if (res.action === 'liked') {
      post.value.like_count++;
      isLiked.value = true;
    } else {
      post.value.like_count--;
      isLiked.value = false;
    }
  } catch (error) {
    console.error(error);
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
};

onLoad((options) => {
  if (options.id) {
    fetchDetail(options.id);
  }
});
</script>

<style>
.page-container {
  background-color: #fff;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.content-scroll {
  flex: 1;
  padding-bottom: 120rpx;
}
.media-swiper {
  width: 100vw;
  height: 100vw;
  background-color: #000;
}
.media-img {
  width: 100%;
  height: 100%;
}

.post-content {
  padding: 32rpx;
}
.post-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
  display: block;
}
.official-tag {
  background: linear-gradient(135deg, #FF2442, #FF5200);
  color: #fff;
  font-size: 24rpx;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
  margin-right: 12rpx;
  font-weight: normal;
  vertical-align: middle;
}
.post-text {
  font-size: 30rpx;
  color: #333;
  line-height: 1.6;
  display: block;
  margin-bottom: 32rpx;
  white-space: pre-wrap;
}

.tags-wrap {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 24rpx;
}
.topic-tag {
  color: #1677FF;
  font-size: 28rpx;
  margin-right: 16rpx;
  margin-bottom: 16rpx;
}

.location {
  display: flex;
  align-items: center;
  background-color: #f5f5f5;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  align-self: flex-start;
  display: inline-flex;
  margin-bottom: 32rpx;
}
.loc-icon { font-size: 24rpx; margin-right: 8rpx; }
.loc-text { font-size: 24rpx; color: #666; }

.post-meta {
  display: flex;
  align-items: center;
  font-size: 24rpx;
  color: #999;
}
.publish-time { margin-right: 24rpx; }

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 110rpx;
  background-color: #fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 32rpx;
  box-shadow: 0 -4rpx 16rpx rgba(0,0,0,0.04);
  padding-bottom: env(safe-area-inset-bottom);
}
.author-info {
  display: flex;
  align-items: center;
}
.avatar {
  width: 70rpx;
  height: 70rpx;
  border-radius: 35rpx;
  margin-right: 16rpx;
}
.author-detail {
  display: flex;
  flex-direction: column;
}
.nickname {
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
}
.tier-tag {
  font-size: 20rpx;
  color: #FF2442;
  background: rgba(255,36,66,0.1);
  padding: 2rpx 8rpx;
  border-radius: 4rpx;
  margin-top: 4rpx;
  align-self: flex-start;
}

.interaction-wrap {
  display: flex;
  align-items: center;
  gap: 32rpx;
}
.action-item {
  display: flex;
  align-items: center;
}
.action-icon {
  font-size: 40rpx;
  color: #333;
  margin-right: 8rpx;
}
.action-icon.active {
  color: #FF2442;
}
.action-count {
  font-size: 26rpx;
  color: #333;
}
</style>