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
  type LucideIcon,
} from 'lucide-react'
import { logout } from '../api'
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

  // Auto-expand the group that holds the active page.
  useEffect(() => {
    const group = GROUPS.find((g) => g.items.some((item) => isActivePath(location.pathname, item.to)))
    if (group) {
      setOpen((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }))
    }
  }, [location.pathname])

  async function handleLogout() {
    try {
      await logout()
    } finally {
      doLogout()
    }
  }

  if (loading) return <div className="loading">লোড হচ্ছে…</div>
  if (!user) return null

  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.perm)),
  })).filter((group) => group.items.length > 0)

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">ফোকাস</span>
          <span className="brand-sub">কক্সবাজার অ্যাডমিন</span>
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

          <a href={SITE_HOME} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} className="nav-ic" />
            সাইট দেখুন ↗
          </a>
        </nav>
        <div className="sidebar-foot">
          <span className="who">
            {user.displayName || user.username}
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

const SITE_HOME =
  import.meta.env.VITE_SITE_URL ||
  (import.meta.env.PROD ? 'https://focuscoxsbazar.com' : 'http://127.0.0.1:3000')
