<template>
  <div class="auth-page">
    <div class="auth-page__bg" aria-hidden="true">
      <div class="auth-orb auth-orb--1" />
      <div class="auth-orb auth-orb--2" />
      <div class="auth-grid" />
    </div>
    <div class="auth-page__content">
      <div class="auth-brand">
        <div class="auth-brand__logo">假</div>
        <h1 class="auth-brand__title">LeaveFlow</h1>
        <p class="auth-brand__tagline">智能请假工作台 · 工作日历计天 · 审批一站完成</p>
      </div>
      <el-card class="auth-card" shadow="never">
        <div class="auth-card__head">
          <h2 class="auth-card__title">欢迎回来</h2>
          <p class="auth-card__sub">登录以继续管理您的请假与审批</p>
        </div>
        <el-form :model="form" label-position="top" @submit.prevent="submit">
          <el-form-item label="用户名">
            <el-input
              v-model="form.username"
              autocomplete="username"
              size="large"
              placeholder="请输入用户名"
            />
          </el-form-item>
          <el-form-item label="密码">
            <el-input
              v-model="form.password"
              type="password"
              autocomplete="current-password"
              size="large"
              placeholder="请输入密码"
              show-password
            />
          </el-form-item>
          <el-button class="auth-submit" type="primary" native-type="submit" :loading="loading">
            登录
          </el-button>
          <div class="auth-extra">
            <router-link to="/register">还没有账号？立即注册</router-link>
          </div>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useStore } from 'vuex'
import { login } from '../api/auth'

const router = useRouter()
const route = useRoute()
const store = useStore()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

async function submit() {
  loading.value = true
  try {
    const res = await login(form)
    if (res.code !== 200 || !res.data) return
    const d = res.data
    store.commit('auth/setAuth', {
      token: d.token,
      user: {
        userId: d.userId,
        username: d.username,
        name: d.name,
        role: d.role,
        avatarUrl: d.avatarUrl
      }
    })
    const red = route.query.redirect
    if (red) router.replace(red)
    else router.replace(d.role === 1 ? '/admin' : '/employee')
  } finally {
    loading.value = false
  }
}
</script>
