import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, clearToken, getToken, me, type AdminUser } from './api'

interface AuthState {
  user: AdminUser | null
  loading: boolean
  /** Non-401 connection error while verifying the stored session. */
  authError: string
  /** Permission check — admins always pass. */
  can: (permission: string) => boolean
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const aliveRef = useRef(true)
  const userRef = useRef<AdminUser | null>(null)
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  async function refresh() {
    if (!getToken()) {
      userRef.current = null
      setUser(null)
      setAuthError('')
      setLoading(false)
      return
    }
    // Only show the full-page loader when we do not already have a user;
    // background refreshes (e.g. after saving the profile) keep the shell mounted.
    if (!userRef.current) setLoading(true)
    setAuthError('')
    let lastError: unknown = null
    // Reloads can race a brief network/API hiccup: retry transient failures
    // instead of throwing a signed-in admin back to the login screen.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const data = await me()
        if (!aliveRef.current) return
        userRef.current = data.user
        setUser(data.user)
        setAuthError('')
        setLoading(false)
        return
      } catch (err) {
        lastError = err
        if (err instanceof ApiError && err.status === 401) {
          if (!aliveRef.current) return
          userRef.current = null
          setUser(null)
          setAuthError('')
          setLoading(false)
          navigate('/login', { replace: true })
          return
        }
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)))
        }
      }
    }
    if (!aliveRef.current) return
    userRef.current = null
    setUser(null)
    setLoading(false)
    const message =
      lastError instanceof ApiError && lastError.message
        ? lastError.message
        : 'সার্ভারের সাথে সংযোগ করা যায়নি — ইন্টারনেট বা API সার্ভার চেক করে আবার চেষ্টা করুন।'
    setAuthError(message)
  }

  useEffect(() => {
    void refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function logout() {
    clearToken()
    userRef.current = null
    setUser(null)
    setAuthError('')
    navigate('/login', { replace: true })
  }

  const can = (permission: string) =>
    !!user && (user.roleSlug === 'admin' || (user.permissions ?? []).includes(permission))

  return (
    <AuthContext.Provider value={{ user, loading, authError, can, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
