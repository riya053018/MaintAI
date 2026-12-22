import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  clearStoredToken,
  getMeApi,
  getStoredToken,
  loginApi,
  logoutApi,
  registerApi,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  const clearSession = useCallback(() => {
    clearStoredToken()
    setUser(null)
  }, [])

  useEffect(() => {
    registerUnauthorizedHandler(clearSession)
    return () => registerUnauthorizedHandler(null)
  }, [clearSession])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setLoading(false)
      return
    }

    let cancelled = false
    getMeApi()
      .then((profile) => {
        if (!cancelled) {
          setUser(profile)
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession()
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [clearSession])

  const login = async (email, password) => {
    const data = await loginApi(email, password)
    setStoredToken(data.access_token)
    setUser(data.user)
    return data.user
  }

  const register = async (fullName, email, password) => {
    return registerApi(fullName, email, password)
  }

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await logoutApi()
      }
    } catch {
      // Client-side token removal still completes stateless logout
    } finally {
      clearSession()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'Admin',
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
