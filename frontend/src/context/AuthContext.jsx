import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('sahulat_user') || 'null'))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!localStorage.getItem('sahulat_token')) { setLoading(false); return }
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => {
      localStorage.removeItem('sahulat_token')
      localStorage.removeItem('sahulat_user')
      setUser(null)
    }).finally(() => setLoading(false))
  }, [])

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    localStorage.setItem('sahulat_token', data.token)
    localStorage.setItem('sahulat_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload)
    localStorage.setItem('sahulat_token', data.token)
    localStorage.setItem('sahulat_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }
  const logout = () => {
    const token = localStorage.getItem('sahulat_token')
    if (token) {
      api.post('/auth/logout', {}, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {})
    }
    localStorage.removeItem('sahulat_token')
    localStorage.removeItem('sahulat_user')
    setUser(null)
  }
  const updateProfile = async (updates) => {
    const { data } = await api.put('/users/profile', updates)
    localStorage.setItem('sahulat_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
