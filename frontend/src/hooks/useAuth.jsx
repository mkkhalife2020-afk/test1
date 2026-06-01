// src/hooks/useAuth.jsx
import { createContext, useContext, useState, useEffect } from 'react'
import { login as apiLogin, pinLogin as apiPinLogin } from '../utils/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ef_user')) } catch { return null }
  })
  const [loading, setLoading] = useState(false)

  const login = async (email, password) => {
    setLoading(true)
    try {
      const { data } = await apiLogin(email, password)
      localStorage.setItem('ef_token', data.token)
      localStorage.setItem('ef_user', JSON.stringify(data.user))
      setUser(data.user)
      return data.user
    } finally {
      setLoading(false)
    }
  }

  const pinLogin = async (name, pin) => {
    setLoading(true)
    try {
      const { data } = await apiPinLogin(name, pin)
      localStorage.setItem('ef_token', data.token)
      localStorage.setItem('ef_user', JSON.stringify(data.user))
      setUser(data.user)
      return data.user
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('ef_token')
    localStorage.removeItem('ef_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, pinLogin, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
