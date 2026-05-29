<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const router = useRouter()
const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  account: '',     // ✅ 改成 account
  password: '',
  role: 'admin'    // ✅ 这个页面是后台登录，可固定传 admin，后端会做角色校验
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
          // ✅ 从 user 对象里取角色和 id
          const user = res.data.data.user
          if (user.role !== 'admin') {
            ElMessage.error('该账号无管理员权限')
            loading.value = false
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