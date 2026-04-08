import http from './http'

export function getMe() {
  return http.get('/api/users/me')
}

export function updateMe(data) {
  return http.put('/api/users/me', data)
}

export function uploadAvatar(file) {
  const form = new FormData()
  form.append('file', file)
  return http.post('/api/users/me/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
