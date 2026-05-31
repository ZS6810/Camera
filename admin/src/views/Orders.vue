<template>
  <div class="orders-container">
    <el-card>
      <el-table :data="orders" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="订单ID" width="100" />
        <el-table-column prop="user_nickname" label="用户" width="120" />
        <el-table-column prop="equipment_name" label="设备名称" width="200" show-overflow-tooltip />
        <el-table-column label="租期" width="200">
          <template #default="scope">
            {{ formatDate(scope.row.start_date) }} ~ {{ formatDate(scope.row.end_date) }}
          </template>
        </el-table-column>
        <el-table-column prop="total_amount" label="总金额" width="120" />
        <el-table-column label="收货信息" width="200" show-overflow-tooltip>
          <template #default="scope">
            <div v-if="scope.row.receiver_name">
              <div>{{ scope.row.receiver_name }} {{ scope.row.receiver_phone }}</div>
              <div style="font-size: 12px; color: #999;">{{ scope.row.receiver_address }}</div>
            </div>
            <div v-else style="color: #ccc;">未填写</div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="scope">
            <el-button 
              v-if="scope.row.status === 'paid'" 
              size="small" 
              type="primary" 
              @click="handleShip(scope.row)"
            >发货</el-button>
            <el-button 
              v-if="['paid', 'shipping', 'renting'].includes(scope.row.status)" 
              size="small" 
              type="danger" 
              @click="handleRefund(scope.row)"
            >退款</el-button>
            <el-button 
              v-if="scope.row.status === 'returning'" 
              size="small" 
              type="success" 
              @click="handleComplete(scope.row)"
            >确认收货</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog title="订单发货" v-model="shipDialogVisible" width="500px">
      <el-form :model="shipForm" label-width="100px">
        <el-form-item label="物流公司编码">
          <el-input v-model="shipForm.carrier_code" placeholder="如：SF (顺丰), YTO (圆通)" />
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="shipForm.tracking_number" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="shipDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitShip">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import request from '../utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const orders = ref([])
const loading = ref(false)

const shipDialogVisible = ref(false)
const shipForm = reactive({
  orderId: null,
  carrier_code: '',
  tracking_number: ''
})

const fetchOrders = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/orders')
    orders.value = res.data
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

const getStatusType = (status) => {
  const map = {
    pending: 'info',
    paid: 'warning',
    shipping: 'primary',
    renting: 'success',
    returning: 'warning',
    completed: 'success',
    cancelled: 'info'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    pending: '待支付',
    paid: '已支付',
    shipping: '运输中',
    renting: '租赁中',
    returning: '归还中',
    completed: '已完成',
    cancelled: '已取消'
  }
  return map[status] || status
}

const handleShip = (row) => {
  shipForm.orderId = row.id
  shipForm.carrier_code = ''
  shipForm.tracking_number = ''
  shipDialogVisible.value = true
}

const submitShip = async () => {
  if (!shipForm.carrier_code || !shipForm.tracking_number) {
    return ElMessage.warning('请填写完整的物流信息')
  }
  try {
    await request.post(`/admin/orders/${shipForm.orderId}/ship`, shipForm)
    ElMessage.success('发货成功')
    shipDialogVisible.value = false
    fetchOrders()
  } catch (error) {
    console.error(error)
  }
}

const handleRefund = (row) => {
  ElMessageBox.prompt('请输入退款金额', '退款', {
    confirmButtonText: '确定退款',
    cancelButtonText: '取消',
    inputPattern: /^\d+(\.\d{1,2})?$/,
    inputErrorMessage: '金额格式不正确'
  }).then(async ({ value }) => {
    try {
      await request.post(`/admin/orders/${row.id}/refund`, { amount: parseFloat(value) })
      ElMessage.success('退款处理成功')
      fetchOrders()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

const handleComplete = (row) => {
  ElMessageBox.confirm('确认已收到归还设备？', '提示', { type: 'warning' })
    .then(async () => {
      try {
        await request.put(`/admin/orders/${row.id}/status`, { status: 'completed' })
        ElMessage.success('操作成功')
        fetchOrders()
      } catch (error) {
        console.error(error)
      }
    }).catch(() => {})
}

onMounted(() => {
  fetchOrders()
})
</script>
