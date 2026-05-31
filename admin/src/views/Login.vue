<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <div class="login-header">光影租赁后台管理系统</div>
      </template>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="0">
        <!-- 改为 account 字段，保留用户图标和合适占位提示 -->
        <el-form-item prop="account">
          <el-input v-model="form.account" placeholder="请输入管理员账号" prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" prefix-icon="Lock" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="login-btn" :loading="loading" @click="handleLogin">登录</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const router = useRouter()
const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  account: '',   // 改为 account，与后端接口一致
  password: '',
  role: 'admin'  // 固定传 admin，后端会做角色校验，防止普通用户登录后台
})

const rules = {
  account: [{ required: true, message: '请输入管理员账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const handleLogin = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const res = await axios.post('http://localhost:3000/api/auth/login', form)
        if (res.data.success) {
          // 修复：从 res.data.data.user 中获取角色和 id
          const user = res.data.data.user
          if (user.role !== 'admin') {
            ElMessage.error('该账号无管理员权限')
            loading.value = false  // 提前返回时记得关闭 loading
            return
          }
          localStorage.setItem('admin_id', user.id)
          ElMessage.success('登录成功')
          router.push('/dashboard')
        } else {
          ElMessage.error(res.data.message)
        }
      } catch (error) {
        ElMessage.error(error.response?.data?.message || '登录失败')
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #2d3a4b;
}
.login-card {
  width: 400px;
}
.login-header {
  text-align: center;
  font-size: 20px;
  font-weight: bold;
}
.login-btn {
  width: 100%;
}
</style>