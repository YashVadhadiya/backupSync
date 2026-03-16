import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [organization, setOrganization] = useState(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    localStorage.removeItem('apiKey')
    localStorage.removeItem('orgId')
    setUser(null)
    setOrganization(null)
  }, [])

  const checkAuth = useCallback(async () => {
    const apiKey = localStorage.getItem('apiKey')
    const orgId = localStorage.getItem('orgId')
    
    if (apiKey && orgId) {
      try {
        const org = await api.getOrganization(orgId)
        setOrganization(org)
        setUser({ email: org.email, name: org.name })
      } catch (error) {
        console.error('Auth check failed:', error)
        logout()
      }
    }
    
    setLoading(false)
  }, [logout])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const login = async (orgId, apiKey) => {
    localStorage.setItem('apiKey', apiKey)
    localStorage.setItem('orgId', orgId)
    
    try {
      const org = await api.getOrganization(orgId)
      setOrganization(org)
      setUser({ email: org.email, name: org.name })
      return true
    } catch (error) {
      logout()
      throw error
    }
  }

  const value = {
    user,
    organization,
    loading,
    isAuthenticated: !!organization,
    login,
    logout,
    refreshOrganization: async () => {
      if (organization?.id) {
        const org = await api.getOrganization(organization.id)
        setOrganization(org)
      }
    }
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
