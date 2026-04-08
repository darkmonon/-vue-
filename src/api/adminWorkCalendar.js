import http from './http'

export function listWorkCalendarByYear(year) {
  return http.get('/api/admin/work-calendar', { params: { year } })
}

export function upsertWorkCalendar(data) {
  return http.post('/api/admin/work-calendar', data)
}

export function deleteWorkCalendar(workDate) {
  return http.delete('/api/admin/work-calendar', { params: { workDate } })
}
