import http from './http'

/**
 * @param params.yearMonth 统计月 yyyy-MM
 * @param params.year 年度按月柱状图所用自然年，默认与 yearMonth 同年
 */
export function getDashboard(params) {
  return http.get('/api/statistics/dashboard', { params })
}
