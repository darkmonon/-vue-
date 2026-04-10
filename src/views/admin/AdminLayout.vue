<template>
  <el-container class="admin-shell">
    <el-aside width="228px" class="admin-aside">
      <div class="admin-logo">
        <span class="admin-logo__mark">管</span>
        <span>管理控制台</span>
      </div>
      <el-menu :default-active="active" router class="admin-menu">
        <el-menu-item index="/admin/pending">
          <el-icon><Clock /></el-icon>
          <span>待办审批</span>
        </el-menu-item>
        <el-menu-item index="/admin/leaves">
          <el-icon><Search /></el-icon>
          <span>请假查询</span>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/leave-balance">
          <el-icon><Medal /></el-icon>
          <span>年假管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/work-calendar">
          <el-icon><Calendar /></el-icon>
          <span>工作日历</span>
        </el-menu-item>
        <el-menu-item index="/admin/stats">
          <el-icon><DataAnalysis /></el-icon>
          <span>统计中心</span>
        </el-menu-item>
        <el-menu-item index="/admin/audit-logs">
          <el-icon><Document /></el-icon>
          <span>操作日志</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="admin-header">
        <span class="admin-header__user">{{ userName }}</span>
        <el-button type="primary" round @click="logout">退出</el-button>
      </el-header>
      <el-main class="admin-canvas">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { Clock, Search, User, Medal, Calendar, DataAnalysis, Document } from '@element-plus/icons-vue'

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
