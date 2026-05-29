<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-title">今日订单数</div>
          <div class="stat-value">{{ stats.orders_today }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-title">总营收</div>
          <div class="stat-value">¥ {{ stats.revenue }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-title">在租设备数</div>
          <div class="stat-value">{{ stats.renting_equipments }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-title">待审核帖子</div>
          <div class="stat-value">{{ stats.pending_posts }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="mt-20">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">近7天订单趋势</div>
          </template>
          <div ref="orderTrendRef" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">热门设备排行</div>
          </template>
          <div ref="popularEquipRef" style="height: 300px"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../utils/request'
import * as echarts from 'echarts'

const stats = ref({
  orders_today: 0,
  revenue: 0,
  renting_equipments: 0,
  pending_posts: 0
})

const orderTrendRef = ref(null)
const popularEquipRef = ref(null)

const fetchStats = async () => {
  try {
    const res = await request.get('/admin/stats')
    stats.value = res.data
  } catch (error) {
    console.error(error)
  }
}

const fetchCharts = async () => {
  try {
    const [trendRes, equipRes] = await Promise.all([
      request.get('/admin/reports/orders-trend'),
      request.get('/admin/reports/popular-equipments')
    ])

    // Render Trend Chart
    const trendChart = echarts.init(orderTrendRef.value)
    const dates = trendRes.data.map(item => item.date.substring(5, 10))
    const counts = trendRes.data.map(item => item.count)
    trendChart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: dates },
      yAxis: { type: 'value' },
      series: [{ data: counts, type: 'line', smooth: true }]
    })

    // Render Popular Equipments Chart
    const equipChart = echarts.init(popularEquipRef.value)
    const equipNames = equipRes.data.map(item => item.name)
    const equipCounts = equipRes.data.map(item => item.order_count)
    equipChart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: equipNames.reverse() },
      series: [{ data: equipCounts.reverse(), type: 'bar' }]
    })

    window.addEventListener('resize', () => {
      trendChart.resize()
      equipChart.resize()
    })
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  fetchStats()
  fetchCharts()
})
</script>

<style scoped>
.mt-20 {
  margin-top: 20px;
}
.stat-card {
  text-align: center;
}
.stat-title {
  color: #909399;
  font-size: 14px;
  margin-bottom: 10px;
}
.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}
</style>
