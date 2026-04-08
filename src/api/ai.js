import http from './http'

export function generateLeaveReason(data) {
  return http.post('/api/ai/leave-reason', data)
}

export function polishApprovalOpinion(data) {
  return http.post('/api/ai/approval-opinion', data)
}
