import http from './http'

/**
 * 与后端一致的工作日天数预览（含法定节假日/调休表）。
 */
export function getWorkingDayCount(params) {
  return http.get('/api/work-calendar/working-day-count', { params })
}
