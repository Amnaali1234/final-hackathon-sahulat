import axios from 'axios'

const productionApiUrl = 'https://backend-five-lemon-76.vercel.app'
const developmentApiUrl = 'http://localhost:5000'
export const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? productionApiUrl : developmentApiUrl)).replace(/\/+$/, '')

const api = axios.create({ baseURL: `${API_URL}/api` })
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sahulat_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    localStorage.removeItem('sahulat_token')
  }
  return Promise.reject(error)
})
export default api
