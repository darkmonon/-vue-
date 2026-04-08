import http from './http'

export function getMyBalance() {
  return http.get('/api/leave-balance/me')
}

export function adminListLeaveBalances(params) {
  return http.get('/api/leave-balance/admin', { params })
}

export function adminUpdateAnnualTotal(userId, data) {
  return http.put(`/api/leave-balance/admin/${userId}`, data)
}
