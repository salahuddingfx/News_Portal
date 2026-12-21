import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu as MenuIcon,
  Newspaper,
  Palette,
  PanelBottom,
  Phone,
  PlusSquare,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import { logout, SITE_URL } from '../api'
import { useAuth } from '../auth'

interface NavItem {
  to: string
  label: string
  perm: string
  icon: LucideIcon
}

interface NavGroup {
  id: string
  label: string
  icon: LucideIcon
  items: NavItem[]
}

const GROUPS: NavGroup[] = [
  {
    id: 'content',
    label: 'কন্টেন্ট',
    icon: Newspaper,
    items: [
      { to: '/posts', label: 'খবর তালিকা', perm: 'posts.view', icon: Newspaper },
      { to: '/posts/new', label: 'নতুন খবর', perm: 'posts.create', icon: PlusSquare },
      { to: '/categories', label: 'ক্যাটাগরি', perm: 'categories.manage', icon: FolderTree },
    ],
  },
  {
    id: 'settings',
    label: 'সেটিংস',
    icon: Settings,
    items: [
      { to: '/settings/brand', label: 'ব্র্যান্ড ও লোগো', perm: 'settings.manage', icon: Palette },
      { to: '/settings/nav', label: 'নেভিগেশন', perm: 'settings.manage', icon: MenuIcon },
      { to: '/settings/footer', label: 'ফুটার', perm: 'settings.manage', icon: PanelBottom },
      { to: '/settings/contact', label: 'যোগাযোগ', perm: 'settings.manage', icon: Phone },
      { to: '/settings/videos', label: 'ভিডিও', perm: 'settings.manage', icon: Video },
      { to: '/settings/ads', label: 'বিজ্ঞাপন', perm: 'settings.manage', icon: Megaphone },
      { to: '/settings/team', label: 'টিম', perm: 'settings.manage', icon: UserRound },
    ],
  },
  {
    id: 'admin',
    label: 'অ্যাডমিন',
    icon: ShieldCheck,
    items: [
      { to: '/users', label: 'ব্যবহারকারী', perm: 'users.manage', icon: Users },
      { to: '/roles', label: 'রোল ও অনুমতি', perm: 'roles.manage', icon: ShieldCheck },
    ],
  },
]

function isActivePath(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(to + '/')
}

export default function Layout() {
  const location = useLocation()
  const { user, loading, can, logout: doLogout } = useAuth()
  const [open, setOpen] = useState<Record<string, boolean>>({ content: true })
  const [navOpen, setNavOpen] = useState(false)

  // Auto-expand the group that holds the active page.
  useEffect(() => {
    const group = GROUPS.find((g) => g.items.some((item) => isActivePath(location.pathname, item.to)))
    if (group) {
      setOpen((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }))
    }
  }, [location.pathname])

  // Close the mobile drawer after navigating.
  useEffect(() => {
    setNavOpen(false)
  }, [location.pathname])

  // Escape closes the drawer; lock page scroll and auto-close when resizing up.
  useEffect(() => {
    if (!navOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setNavOpen(false)
    }
    function handleResize() {
      if (window.innerWidth > 900) setNavOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    window.addEventListener('resize', handleResize)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKey)
      window.removeEventListener('resize', handleResize)
    }
  }, [navOpen])

  async function handleLogout() {
    try {
      await logout()
    } finally {
      doLogout()
    }
  }

  if (loading) return <div className="loading">লোড হচ্ছে…</div>
  if (!user) return null

  const displayName = user.displayName || user.username

  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.perm)),
  })).filter((group) => group.items.length > 0)

  return (
    <div className={`admin-shell${navOpen ? ' nav-open' : ''}`}>
      <header className="mobile-bar">
        <button
          type="button"
          className="mobile-nav-btn"
          aria-label={navOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
          aria-controls="admin-sidebar"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((prev) => !prev)}
        >
          {navOpen ? <X size={20} /> : <MenuIcon size={20} />}
        </button>
        <div className="mobile-brand">
          <span className="mobile-brand-mark">ফোকাস</span>
          <span className="mobile-brand-sub">কক্সবাজার অ্যাডমিন</span>
        </div>
        <span className="mobile-user" title={user.username}>
          {displayName}
        </span>
      </header>

      <div
        className={`sidebar-backdrop${navOpen ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setNavOpen(false)}
      />

      <aside id="admin-sidebar" className={`sidebar${navOpen ? ' is-open' : ''}`}>
        <div className="brand">
          <div className="brand-text">
            <span className="brand-mark">ফোকাস</span>
            <span className="brand-sub">কক্সবাজার অ্যাডমিন</span>
          </div>
          <button
            type="button"
            className="sidebar-close"
            aria-label="মেনু বন্ধ করুন"
            onClick={() => setNavOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <nav>
          {can('dashboard.view') && (
            <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'on' : '')}>
              <LayoutDashboard size={17} className="nav-ic" />
              ড্যাশবোর্ড
            </NavLink>
          )}

          {groups.map((group) => {
            const GroupIcon = group.icon
            const expanded = Boolean(open[group.id])
            return (
              <div key={group.id} className={`nav-group${expanded ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="nav-group-head"
                  aria-expanded={expanded}
                  onClick={() =>
                    setOpen((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                  }
                >
                  <GroupIcon size={17} className="nav-ic" />
                  <span className="nav-label">{group.label}</span>
                  <ChevronDown size={15} className="chev" />
                </button>
                <div className="nav-sub">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end
                        className={({ isActive }) => (isActive ? 'on' : '')}
                      >
                        <ItemIcon size={15} className="nav-ic" />
                        {item.label}
                      </NavLink>
                    )
                  })}
                </div>
              </div>
            )
          })}

          <a href={SITE_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} className="nav-ic" />
            সাইট দেখুন ↗
          </a>
        </nav>
        <div className="sidebar-foot">
          <span className="who">
            {displayName}
            {user.roleName && <span className="who-role">{user.roleName}</span>}
          </span>
          <button type="button" className="link-btn" onClick={handleLogout}>
            <LogOut size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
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
