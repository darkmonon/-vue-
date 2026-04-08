import http from './http'

export function listAuditLogs(params) {
  return http.get('/api/admin/audit-logs', { params })
}
