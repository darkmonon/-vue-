<template>
  <el-container class="layout">
    <el-aside width="200px" class="aside">
      <div class="logo">管理端</div>
      <el-menu :default-active="active" router>
        <el-menu-item index="/admin/pending">待办审批</el-menu-item>
        <el-menu-item index="/admin/leaves">请假查询</el-menu-item>
        <el-menu-item index="/admin/users">用户管理</el-menu-item>
        <el-menu-item index="/admin/leave-balance">年假管理</el-menu-item>
        <el-menu-item index="/admin/work-calendar">工作日历</el-menu-item>
        <el-menu-item index="/admin/stats">统计中心</el-menu-item>
        <el-menu-item index="/admin/audit-logs">操作日志</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <span>{{ userName }}</span>
        <el-button link type="primary" @click="logout">退出</el-button>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'

const store = useStore()
const route = useRoute()
const router = useRouter()
const userName = computed(() => store.state.auth.user?.name || '')
const active = computed(() => route.path)

function logout() {
  store.commit('auth/clear')
  router.push('/login')
}
</script>

<style scoped>
.layout {
  min-height: 100vh;
}
.aside {
  background: #0f172a;
  color: #fff;
}
.logo {
  padding: 16px;
  font-weight: 700;
  color: #fff;
}
.header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  border-bottom: 1px solid #eee;
}
</style>
