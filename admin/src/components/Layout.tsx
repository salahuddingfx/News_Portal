import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { logout, getToken } from '../api'
import { useEffect, useState } from 'react'
import { me, type AdminUser } from '../api'

export default function Layout() {
  const navigate = useNavigate()
  const [user, setUser] = useState<AdminUser | null>(null)

  useEffect(() => {
    if (!getToken()) return
    me()
      .then((data) => setUser(data.user))
      .catch(() => navigate('/login', { replace: true }))
  }, [navigate])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">ফোকাস</span>
          <span className="brand-sub">কক্সবাজার অ্যাডমিন</span>
        </div>
        <nav>
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'on' : '')}>
            ড্যাশবোর্ড
          </NavLink>
          <NavLink to="/posts" className={({ isActive }) => (isActive ? 'on' : '')}>
            খবর
          </NavLink>
          <NavLink to="/posts/new" className={({ isActive }) => (isActive ? 'on' : '')}>
            নতুন খবর
          </NavLink>
          <NavLink to="/categories" className={({ isActive }) => (isActive ? 'on' : '')}>
            ক্যাটাগরি
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => (isActive ? 'on' : '')}>
            সেটিংস
          </NavLink>
          <a href={SITE_HOME} target="_blank" rel="noopener noreferrer">
            সাইট দেখুন ↗
          </a>
        </nav>
        <div className="sidebar-foot">
          {user && <span className="who">{user.displayName || user.username}</span>}
          <button type="button" className="link-btn" onClick={handleLogout}>
            লগআউট
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}

const SITE_HOME =
  import.meta.env.VITE_SITE_URL ||
  (import.meta.env.PROD ? 'https://focuscoxsbazar.com' : 'http://127.0.0.1:3000')
