import { useEffect, useMemo, useState } from 'react'
import http from '../api/http'
import AuthContext from './context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    http.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    async login(credentials) {
      const { data } = await http.post('/auth/login', credentials)
      setUser(data.user)
    },
    async register(details) {
      const { data } = await http.post('/auth/register', details)
      setUser(data.user)
    },
    async logout() {
      try {
        await http.post('/auth/logout')
      } finally {
        setUser(null)
      }
    },
  }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
