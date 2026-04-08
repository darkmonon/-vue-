import http from './http'

export function adminListUsers(params) {
  return http.get('/api/admin/users', { params })
}

export function adminGetUser(id) {
  return http.get(`/api/admin/users/${id}`)
}

export function adminCreateUser(data) {
  return http.post('/api/admin/users', data)
}

export function adminUpdateUser(id, data) {
  return http.put(`/api/admin/users/${id}`, data)
}

export function adminResetUserPassword(id) {
  return http.post(`/api/admin/users/${id}/reset-password`)
}
