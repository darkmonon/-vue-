import axios from 'axios'
import store from '../store'
import { ElMessage } from 'element-plus'
import router from '../router'

const http = axios.create({
  baseURL: '/',
  timeout: 60000
})

http.interceptors.request.use((config) => {
  const token = store.state.auth.token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * 统一在拦截器里提示错误。
 * 业务失败（HTTP 200 且 code!==200）与网络/HTTP 错误一律 resolve，避免 Promise.reject
 * 触发 webpack-dev-server 全屏 “Uncaught runtime errors” 遮罩；调用方需判断 res.code === 200。
 */
http.interceptors.response.use(
  (res) => {
    const body = res.data
    if (body && typeof body.code === 'number' && body.code !== 200) {
      ElMessage.error(body.message || '请求失败')
      return body
    }
    return body
  },
  (err) => {
    const data = err.response?.data
    const msg = (data && data.message) || err.message || '网络错误'
    if (err.response?.status === 401) {
      store.commit('auth/clear')
      router.push({ name: 'login' })
    }
    ElMessage.error(msg)
    const code =
      data && typeof data.code === 'number'
        ? data.code
        : err.response?.status || 500
    return Promise.resolve({
      code,
      message: msg,
      data: null
    })
  }
)

export default http
