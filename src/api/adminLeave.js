import http from './http'

/**
 * 管理端：分页查询全部请假（含已审核完毕）。
 */
export function listAdminLeaveApplications(params) {
  /** 与 LeaveApplicationController 对齐，避免独立 Controller 未加载时出现 404 */
  return http.get('/api/leave-applications/admin/all', { params })
}
