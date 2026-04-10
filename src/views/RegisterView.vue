<template>
  <div class="auth-page">
    <div class="auth-page__bg" aria-hidden="true">
      <div class="auth-orb auth-orb--1" />
      <div class="auth-orb auth-orb--2" />
      <div class="auth-grid" />
    </div>
    <div class="auth-page__content">
      <div class="auth-brand">
        <div class="auth-brand__logo">注</div>
        <h1 class="auth-brand__title">加入 LeaveFlow</h1>
        <p class="auth-brand__tagline">注册员工账号，提交请假、上传证明、实时查看审批进度。</p>
      </div>
      <el-card class="auth-card" shadow="never">
        <div class="auth-card__head">
          <h2 class="auth-card__title">员工注册</h2>
          <p class="auth-card__sub">信息仅用于本系统身份识别与联系</p>
        </div>
        <el-form :model="form" label-position="top" @submit.prevent="submit">
          <el-form-item label="用户名" required>
            <el-input v-model="form.username" minlength="3" size="large" placeholder="至少 3 个字符" />
          </el-form-item>
          <el-form-item label="密码" required>
            <el-input
              v-model="form.password"
              type="password"
              minlength="6"
              size="large"
              placeholder="至少 6 位"
              show-password
            />
          </el-form-item>
          <el-form-item label="姓名" required>
            <el-input v-model="form.name" size="large" placeholder="真实姓名" />
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input v-model="form.email" size="large" placeholder="选填" />
          </el-form-item>
          <el-form-item label="手机">
            <el-input v-model="form.phone" size="large" placeholder="选填" />
          </el-form-item>
          <el-button class="auth-submit" type="primary" native-type="submit" :loading="loading">
            注册
          </el-button>
          <div class="auth-extra">
            <router-link to="/login">已有账号？返回登录</router-link>
          </div>
        </el-form>
      </el-card>
    </div>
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
