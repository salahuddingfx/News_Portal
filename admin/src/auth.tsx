import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearToken, getToken, me, type AdminUser } from './api'

interface AuthState {
  user: AdminUser | null
  loading: boolean
  /** Permission check — admins always pass. */
  can: (permission: string) => boolean
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)

  async function refresh() {
    if (!getToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const data = await me()
      setUser(data.user)
    } catch {
      setUser(null)
      navigate('/login', { replace: true })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function logout() {
    clearToken()
    setUser(null)
    navigate('/login', { replace: true })
  }

  const can = (permission: string) =>
    !!user && (user.roleSlug === 'admin' || (user.permissions ?? []).includes(permission))

  return (
    <AuthContext.Provider value={{ user, loading, can, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
