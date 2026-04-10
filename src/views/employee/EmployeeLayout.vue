<template>
  <div class="emp-shell">
    <el-header class="emp-header">
      <div class="emp-header__brand">
        <div class="emp-header__logo">假</div>
        <div class="emp-header__text">
          <p class="emp-header__title">员工工作台</p>
          <p class="emp-header__sub">LeaveFlow · 请假与假期</p>
        </div>
      </div>
      <div class="emp-header__right">
        <el-badge :value="unread" :hidden="unread === 0" :max="99" class="bell-wrap">
          <el-button class="emp-bell-btn" circle :icon="Bell" @click="openNotifyDrawer" />
        </el-badge>
        <div class="emp-header__user-row">
          <el-avatar :size="38" :src="avatarUrl || undefined" class="emp-header__avatar">
            {{ userInitial }}
          </el-avatar>
          <span class="emp-header__user">{{ userName }}</span>
        </div>
        <el-button type="primary" plain round @click="logout">退出</el-button>
      </div>
    </el-header>
    <el-main class="emp-main">
      <div class="emp-main__inner">
        <router-view />
      </div>
    </el-main>

    <el-drawer
      v-model="drawerVisible"
      title="消息与通知"
      size="400px"
      destroy-on-close
      class="emp-drawer"
    >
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
            class="emp-notify-item"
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
  </div>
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
const avatarUrl = computed(() => store.state.auth.user?.avatarUrl || '')
/** 无头像图片时展示姓名首字 */
const userInitial = computed(() => {
  const n = userName.value?.trim()
  if (!n) {
    return '?'
  }
  return n.charAt(0)
})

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
.emp-header__user-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.emp-header__avatar {
  flex-shrink: 0;
  border: 2px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);
  font-weight: 700;
  background: linear-gradient(135deg, #334155, #475569) !important;
  color: #f8fafc !important;
}

.emp-header__user-row .emp-header__user {
  padding: 0;
  border: none;
  background: transparent;
  font-size: 14px;
  font-weight: 600;
  color: #f1f5f9;
}

.notify-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.notify-item__title {
  font-weight: 600;
  font-size: 14px;
  color: #0f172a;
}
.notify-item__time {
  font-size: 12px;
  color: #64748b;
  margin: 4px 0 6px;
}
.notify-item__body {
  font-size: 13px;
  color: #475569;
  white-space: pre-wrap;
  line-height: 1.5;
}
</style>
