<template>
  <el-container class="layout">
    <el-header class="header">
      <span class="title">员工端 · 请假审批</span>
      <div class="right">
        <el-badge :value="unread" :hidden="unread === 0" :max="99" class="bell-wrap">
          <el-button class="bell-btn" circle :icon="Bell" @click="openNotifyDrawer" />
        </el-badge>
        <span>{{ userName }}</span>
        <el-button link type="primary" @click="logout">退出</el-button>
      </div>
    </el-header>
    <el-main>
      <router-view />
    </el-main>

    <!-- 站内通知：审批结果等（邮件为后端占位日志） -->
    <el-drawer v-model="drawerVisible" title="消息与通知" size="400px" destroy-on-close>
      <div class="notify-toolbar">
        <el-button size="small" :disabled="notifyLoading" @click="loadNotifyList">刷新</el-button>
        <el-button size="small" type="primary" plain :disabled="unread === 0" @click="markAllRead">
          全部已读
        </el-button>
      </div>
      <el-scrollbar max-height="70vh">
        <div v-loading="notifyLoading" class="notify-list">
          <el-empty v-if="!notifyRecords.length && !notifyLoading" description="暂无通知" />
          <div
            v-for="n in notifyRecords"
            :key="n.id"
            class="notify-item"
            :class="{ 'is-unread': !n.read }"
            @click="onNotifyClick(n)"
          >
            <div class="notify-item__title">{{ n.title }}</div>
            <div class="notify-item__time">{{ formatNotifyTime(n.createdAt) }}</div>
            <div class="notify-item__body">{{ n.content }}</div>
          </div>
        </div>
      </el-scrollbar>
    </el-drawer>
  </el-container>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { Bell } from '@element-plus/icons-vue'
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead
} from '../../api/notification'

const store = useStore()
const router = useRouter()
const userName = computed(() => store.state.auth.user?.name || '')

const unread = ref(0)
const drawerVisible = ref(false)
const notifyLoading = ref(false)
const notifyRecords = ref([])

let pollTimer = null

async function refreshUnread() {
  const res = await getUnreadNotificationCount()
  if (res.code === 200 && res.data != null) {
    unread.value = Number(res.data) || 0
  }
}

async function loadNotifyList() {
  notifyLoading.value = true
  try {
    const res = await listNotifications({ page: 1, size: 50 })
    if (res.code === 200 && res.data?.records) {
      notifyRecords.value = res.data.records
    }
  } finally {
    notifyLoading.value = false
  }
}

function openNotifyDrawer() {
  drawerVisible.value = true
  void loadNotifyList()
}

async function onNotifyClick(n) {
  if (!n.read) {
    const res = await markNotificationRead(n.id)
    if (res.code === 200) {
      n.read = true
      await refreshUnread()
    }
  }
}

async function markAllRead() {
  const res = await markAllNotificationsRead()
  if (res.code !== 200) return
  notifyRecords.value = notifyRecords.value.map((x) => ({ ...x, read: true }))
  unread.value = 0
}

function formatNotifyTime(v) {
  if (v == null || v === '') return ''
  return String(v).replace('T', ' ').slice(0, 19)
}

function logout() {
  store.commit('auth/clear')
  router.push('/login')
}

onMounted(() => {
  void refreshUnread()
  pollTimer = window.setInterval(refreshUnread, 60000)
})

onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
  }
})
</script>

<style scoped>
.layout {
  min-height: 100vh;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #1e3a5f;
  color: #fff;
}
.title {
  font-weight: 600;
}
.right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.bell-wrap {
  margin-right: 4px;
}
.bell-btn {
  background: rgba(255, 255, 255, 0.12);
  border: none;
  color: #fff;
}
.bell-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}
.notify-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.notify-item {
  padding: 12px 10px;
  border-radius: 8px;
  border: 1px solid #e8ecf1;
  margin-bottom: 10px;
  cursor: pointer;
  background: #fafbfc;
}
.notify-item.is-unread {
  border-color: #c6daf3;
  background: #f0f7ff;
}
.notify-item__title {
  font-weight: 600;
  font-size: 14px;
  color: #1a202c;
}
.notify-item__time {
  font-size: 12px;
  color: #909399;
  margin: 4px 0 6px;
}
.notify-item__body {
  font-size: 13px;
  color: #606266;
  white-space: pre-wrap;
  line-height: 1.5;
}
</style>
