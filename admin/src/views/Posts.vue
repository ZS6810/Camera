<template>
  <div class="posts-container">
    <el-card>
      <el-table :data="posts" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="author_nickname" label="作者" width="120" />
        <el-table-column prop="post_type" label="类型" width="100">
          <template #default="scope">
            <el-tag :type="getTypeColor(scope.row.post_type)">
              {{ getTypeText(scope.row.post_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusColor(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_official" label="官方" width="80">
          <template #default="scope">
            <el-switch
              v-model="scope.row.is_official"
              :active-value="1"
              :inactive-value="0"
              @change="val => handleOfficialChange(scope.row, val)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button 
              v-if="scope.row.status === 'pending_review'" 
              size="small" 
              type="success" 
              @click="handleAudit(scope.row, 'approve')"
            >通过</el-button>
            <el-button 
              v-if="scope.row.status === 'pending_review'" 
              size="small" 
              type="danger" 
              @click="handleAudit(scope.row, 'reject')"
            >驳回</el-button>
            <el-button size="small" @click="handleView(scope.row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog title="帖子详情" v-model="viewDialogVisible" width="600px">
      <div v-if="currentPost">
        <h3>{{ currentPost.title }}</h3>
        <div v-html="currentPost.content"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const posts = ref([])
const loading = ref(false)
const viewDialogVisible = ref(false)
const currentPost = ref(null)

const fetchPosts = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/posts')
    posts.value = res.data
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const getTypeColor = (type) => {
  const map = { standard: 'info', travel: 'success', shooting: 'warning' }
  return map[type] || 'info'
}

const getTypeText = (type) => {
  const map = { standard: '普通帖子', travel: '旅游攻略', shooting: '拍摄攻略' }
  return map[type] || type
}

const getStatusColor = (status) => {
  const map = { draft: 'info', pending_review: 'warning', published: 'success', rejected: 'danger' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { draft: '草稿', pending_review: '待审核', published: '已发布', rejected: '已驳回' }
  return map[status] || status
}

const handleAudit = (row, action) => {
  if (action === 'reject') {
    ElMessageBox.prompt('请输入驳回理由', '驳回审核', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /\S+/,
      inputErrorMessage: '驳回理由不能为空'
    }).then(async ({ value }) => {
      try {
        await request.post(`/admin/posts/${row.id}/audit`, { action, reason: value })
        ElMessage.success(`已驳回该帖子`)
        fetchPosts()
      } catch (error) {
        console.error(error)
      }
    }).catch(() => {})
  } else {
    ElMessageBox.confirm(`确定要通过该帖子吗？`, '审核', { type: 'warning' })
      .then(async () => {
        try {
          await request.post(`/admin/posts/${row.id}/audit`, { action })
          ElMessage.success(`审核通过成功`)
          fetchPosts()
        } catch (error) {
          console.error(error)
        }
      }).catch(() => {})
  }
}

const handleOfficialChange = async (row, val) => {
  try {
    await request.put(`/admin/posts/${row.id}/official`, { is_official: val })
    ElMessage.success('状态更新成功')
  } catch (error) {
    row.is_official = val === 1 ? 0 : 1 // revert
    console.error(error)
  }
}

const handleView = (row) => {
  currentPost.value = row
  viewDialogVisible.value = true
}

onMounted(() => {
  fetchPosts()
})
</script>
