import axios from 'axios'
import store from '../store'
import { ElMessage } from 'element-plus'

/**
 * 导出请假申请 Excel（blob 下载，绕过 JSON 拦截器对文件的解析）。
 */
export async function downloadLeaveApplicationsExcel(params) {
  const token = store.state.auth.token
  try {
    const res = await axios.get('/api/admin/export/leave-applications', {
      params,
      baseURL: '/',
      responseType: 'blob',
      timeout: 120000,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
    const blob = res.data
    if (blob.type && blob.type.includes('application/json')) {
      const text = await blob.text()
      try {
        const j = JSON.parse(text)
        ElMessage.error(j.message || '导出失败')
      } catch {
        ElMessage.error('导出失败')
      }
      return
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `请假记录_${new Date().toISOString().slice(0, 10)}.xlsx`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ElMessage.success('已开始下载')
  } catch (e) {
    ElMessage.error(e.message || '导出失败')
  }
}
