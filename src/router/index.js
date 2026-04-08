import { createRouter, createWebHistory } from 'vue-router'
import store from '../store'

const routes = [
  { path: '/', redirect: '/login' },
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { guest: true }
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/RegisterView.vue'),
    meta: { guest: true }
  },
  {
    path: '/employee',
    component: () => import('../views/employee/EmployeeLayout.vue'),
    meta: { requiresAuth: true, roles: [0] },
    children: [
      { path: '', name: 'employee', component: () => import('../views/employee/EmployeeHome.vue') }
    ]
  },
  {
    path: '/admin',
    component: () => import('../views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true, roles: [1] },
    children: [
      { path: '', redirect: '/admin/pending' },
      { path: 'pending', name: 'admin-pending', component: () => import('../views/admin/AdminPending.vue') },
      { path: 'leaves', name: 'admin-leaves', component: () => import('../views/admin/AdminAllLeaves.vue') },
      { path: 'users', name: 'admin-users', component: () => import('../views/admin/AdminUsers.vue') },
      { path: 'leave-balance', name: 'admin-leave-balance', component: () => import('../views/admin/AdminLeaveBalance.vue') },
      { path: 'work-calendar', name: 'admin-work-calendar', component: () => import('../views/admin/AdminWorkCalendar.vue') },
      { path: 'audit-logs', name: 'admin-audit-logs', component: () => import('../views/admin/AdminAuditLog.vue') },
      { path: 'stats', name: 'admin-stats', component: () => import('../views/admin/AdminDashboard.vue') }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
})

router.beforeEach((to, from, next) => {
  const logged = store.getters['auth/isLoggedIn']
  const role = store.getters['auth/role']

  if (to.meta.guest && logged) {
    return next(role === 1 ? '/admin' : '/employee')
  }
  if (to.meta.requiresAuth && !logged) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }
  if (to.meta.roles && !to.meta.roles.includes(role)) {
    return next(role === 1 ? '/admin' : '/employee')
  }
  next()
})

export default router
