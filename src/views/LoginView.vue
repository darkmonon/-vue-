<template>
  <div class="page">
    <el-card class="box">
      <h2>登录</h2>
      <el-form :model="form" @submit.prevent="submit">
        <el-form-item label="用户名">
          <el-input v-model="form.username" autocomplete="username" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" autocomplete="current-password" />
        </el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading" style="width:100%">登录</el-button>
        <div class="extra">
          <router-link to="/register">注册账号</router-link>
        </div>
      </el-form>
    </el-card>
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

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e3a5f 0%, #2c5282 100%);
}
.box {
  width: 400px;
}
.extra {
  margin-top: 12px;
  text-align: center;
}
</style>
