import http from './http'

/** 分页查询当前用户站内通知 */
export function listNotifications(params) {
  return http.get('/api/notifications', { params })
}

/** 未读条数（头部红点） */
export function getUnreadNotificationCount() {
  return http.get('/api/notifications/unread-count')
}

/** 单条标记已读 */
export function markNotificationRead(id) {
  return http.patch(`/api/notifications/${id}/read`)
}

/** 全部标记已读 */
export function markAllNotificationsRead() {
  return http.patch('/api/notifications/read-all')
}
