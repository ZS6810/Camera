<template>
  <div class="coupons-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">创建优惠券模板</el-button>
      </div>
      <el-table :data="templates" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="名称" width="150" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.type === 'discount' ? 'warning' : 'success'">
              {{ scope.row.type === 'discount' ? '折扣券' : '满减券' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="面值" width="100">
          <template #default="scope">
            {{ scope.row.type === 'discount' ? `${scope.row.value}折` : `¥${scope.row.value}` }}
          </template>
        </el-table-column>
        <el-table-column prop="min_amount" label="使用门槛(元)" width="120" />
        <el-table-column label="有效期" width="200">
          <template #default="scope">
            {{ formatDate(scope.row.valid_from) }} ~ {{ formatDate(scope.row.valid_to) }}
          </template>
        </el-table-column>
        <el-table-column prop="total_count" label="发放总量" width="100" />
        <el-table-column prop="issued_count" label="已领数量" width="100" />
      </el-table>
    </el-card>

    <el-dialog title="创建优惠券模板" v-model="dialogVisible" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="类型">
          <el-radio-group v-model="form.type">
            <el-radio label="fixed">满减券</el-radio>
            <el-radio label="discount">折扣券</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="面值">
          <el-input-number v-model="form.value" :min="0" :precision="2" />
          <span style="margin-left: 10px; color: #999">
            {{ form.type === 'discount' ? '输入 0.1-9.9 表示折扣' : '元' }}
          </span>
        </el-form-item>
        <el-form-item label="使用门槛">
          <el-input-number v-model="form.min_amount" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="有效期">
          <el-date-picker
            v-model="form.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="发放总量">
          <el-input-number v-model="form.total_count" :min="1" :precision="0" />
        </el-form-item>
        <el-form-item label="每人限领">
          <el-input-number v-model="form.per_user_limit" :min="1" :precision="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import request from '../utils/request'
import { ElMessage } from 'element-plus'

const templates = ref([])
const loading = ref(false)
const dialogVisible = ref(false)

const form = reactive({
  name: '',
  type: 'fixed',
  value: 0,
  min_amount: 0,
  dateRange: [],
  total_count: 100,
  per_user_limit: 1
})

const fetchTemplates = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/coupons/templates')
    templates.value = res.data
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  return dateString.substring(0, 10)
}

const handleAdd = () => {
  Object.assign(form, {
    name: '',
    type: 'fixed',
    value: 0,
    min_amount: 0,
    dateRange: [],
    total_count: 100,
    per_user_limit: 1
  })
  dialogVisible.value = true
}

const submitForm = async () => {
  if (!form.name || !form.dateRange || form.dateRange.length !== 2) {
    return ElMessage.warning('请填写完整信息')
  }
  const submitData = {
    ...form,
    valid_from: form.dateRange[0],
    valid_to: form.dateRange[1]
  }
  delete submitData.dateRange

  try {
    await request.post('/admin/coupons/templates', submitData)
    ElMessage.success('创建成功')
    dialogVisible.value = false
    fetchTemplates()
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  fetchTemplates()
})
</script>

<style scoped>
.toolbar {
  margin-bottom: 20px;
}
</style>
