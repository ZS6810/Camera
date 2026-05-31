<template>
  <div class="equipments-container">
    <el-card>
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">添加设备</el-button>
      </div>
      <el-table :data="equipments" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="图片" width="100">
          <template #default="scope">
            <el-image :src="scope.row.image_url" style="width: 50px; height: 50px" fit="cover" />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" width="200" />
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column prop="daily_price" label="日租金(元)" width="120" />
        <el-table-column prop="deposit" label="押金(元)" width="120" />
        <el-table-column prop="stock" label="库存" width="100" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'">
              {{ scope.row.status === 'active' ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="设备名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category" style="width: 100%">
            <el-option label="相机" value="camera" />
            <el-option label="镜头" value="lens" />
            <el-option label="配件" value="accessory" />
          </el-select>
        </el-form-item>
        <el-form-item label="日租金">
          <el-input-number v-model="form.daily_price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="押金">
          <el-input-number v-model="form.deposit" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="库存">
          <el-input-number v-model="form.stock" :min="0" :precision="0" />
        </el-form-item>
        <el-form-item label="状态" v-if="form.id">
          <el-radio-group v-model="form.status">
            <el-radio label="active">上架</el-radio>
            <el-radio label="inactive">下架</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="设备图片">
          <el-upload
            class="avatar-uploader"
            action="http://localhost:3000/api/upload"
            :show-file-list="false"
            :on-success="handleUploadSuccess"
            :before-upload="beforeUpload"
          >
            <img v-if="form.image_url" :src="form.image_url" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" />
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
import { ElMessage, ElMessageBox } from 'element-plus'

const equipments = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('添加设备')

const form = reactive({
  id: null,
  name: '',
  category: 'camera',
  daily_price: 0,
  deposit: 0,
  stock: 0,
  status: 'active',
  image_url: '',
  description: ''
})

const fetchEquipments = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/equipments')
    equipments.value = res.data
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  dialogTitle.value = '添加设备'
  Object.assign(form, {
    id: null,
    name: '',
    category: 'camera',
    daily_price: 0,
    deposit: 0,
    stock: 0,
    status: 'active',
    image_url: '',
    description: ''
  })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑设备'
  Object.assign(form, row)
  dialogVisible.value = true
}

const handleUploadSuccess = (res, file) => {
  if (res.success) {
    form.image_url = res.data.url
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(res.message || '图片上传失败')
  }
}

const beforeUpload = (file) => {
  const isImage = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp'
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('上传头像图片只能是 JPG/PNG/WEBP 格式!')
  }
  if (!isLt5M) {
    ElMessage.error('上传头像图片大小不能超过 5MB!')
  }
  return isImage && isLt5M
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除设备 ${row.name} 吗？`, '提示', { type: 'warning' })
    .then(async () => {
      try {
        await request.delete(`/admin/equipments/${row.id}`)
        ElMessage.success('删除成功')
        fetchEquipments()
      } catch (error) {
        console.error(error)
      }
    }).catch(() => {})
}

const submitForm = async () => {
  try {
    if (form.id) {
      await request.put(`/admin/equipments/${form.id}`, form)
      ElMessage.success('更新成功')
    } else {
      await request.post('/admin/equipments', form)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    fetchEquipments()
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  fetchEquipments()
})
</script>

<style scoped>
.toolbar {
  margin-bottom: 20px;
}
.avatar-uploader .avatar {
  width: 178px;
  height: 178px;
  display: block;
  object-fit: cover;
}
</style>

<style>
.avatar-uploader .el-upload {
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
}

.avatar-uploader .el-upload:hover {
  border-color: var(--el-color-primary);
}

.el-icon.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 178px;
  height: 178px;
  text-align: center;
}
</style>
