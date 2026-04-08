import http from './http'

export function createApplication(data) {
  return http.post('/api/leave-applications', data)
}

export function listMyApplications(params) {
  return http.get('/api/leave-applications', { params })
}

/** 本人待审批+已同意请假的日期区间，用于禁用日历选择 */
export function getMyOccupiedRanges() {
  return http.get('/api/leave-applications/occupied-ranges')
}

export function getApplication(id) {
  return http.get(`/api/leave-applications/${id}`)
}

export function listPending(params) {
  return http.get('/api/leave-applications/pending', { params })
}

export function approve(id, data) {
  return http.patch(`/api/leave-applications/${id}/approve`, data)
}

export function reject(id, data) {
  return http.patch(`/api/leave-applications/${id}/reject`, data)
}

/** 撤销待审批申请（status 变为 3） */
export function withdrawApplication(id) {
  return http.patch(`/api/leave-applications/${id}/withdraw`)
}

/** 请假日历：与某年某月相交的请假区间 */
export function getCalendarMonth(year, month) {
  return http.get('/api/leave-applications/calendar-month', { params: { year, month } })
}

/** 上传请假附件（multipart，字段名 file） */
export function uploadLeaveAttachment(leaveId, file) {
  const form = new FormData()
  form.append('file', file)
  return http.post(`/api/leave-applications/${leaveId}/attachments`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

/**
 * 下载附件（需登录，走鉴权接口；浏览器触发保存）
 * @param {number} leaveId 请假单 ID
 * @param {number} attId 附件 ID
 * @param {string} filename 建议文件名
 */
export async function downloadLeaveAttachmentFile(leaveId, attId, filename) {
  const res = await http.get(`/api/leave-applications/${leaveId}/attachments/${attId}/file`, {
    responseType: 'blob'
  })
  if (res && typeof res.code === 'number' && res.code !== 200) {
    return
  }
  const blob = res instanceof Blob ? res : new Blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename || 'attachment'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
