<template>
  <div class="page">
    <el-card class="box">
      <h2>注册（员工）</h2>
      <el-form :model="form" label-width="80px" @submit.prevent="submit">
        <el-form-item label="用户名" required>
          <el-input v-model="form.username" minlength="3" />
        </el-form-item>
        <el-form-item label="密码" required>
          <el-input v-model="form.password" type="password" minlength="6" />
        </el-form-item>
        <el-form-item label="姓名" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item label="手机">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading" style="width:100%">注册</el-button>
        <div class="extra">
          <router-link to="/login">返回登录</router-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { register } from '../api/auth'
import { ElMessage } from 'element-plus'

const router = useRouter()
const loading = ref(false)
const form = reactive({
  username: '',
  password: '',
  name: '',
  email: '',
  phone: ''
})

async function submit() {
  loading.value = true
  try {
    const res = await register(form)
    if (res.code !== 200) return
    ElMessage.success('注册成功，请登录')
    router.push('/login')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e3a5f 0%, #2c5282 100%);
}
.box {
  width: 440px;
}
.extra {
  margin-top: 12px;
  text-align: center;
}
</style>
