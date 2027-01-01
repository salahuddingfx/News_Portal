import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Briefcase,
  CalendarDays,
  ChevronDown,
  ExternalLink,
  FolderTree,
  Info,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Mail,
  Menu as MenuIcon,
  Moon,
  Newspaper,
  Palette,
  PanelBottom,
  Phone,
  PlusSquare,
  Send,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import { logout, SITE_URL } from '../api'
import UserAvatar from './UserAvatar'
import { useAuth } from '../auth'
import { useLiveEvents, useLiveStatus } from '../live'
import { useTheme } from '../theme'
import { useToast } from '../toast'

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
      { to: '/trash', label: 'ট্র্যাশ', perm: 'posts.view', icon: Trash2 },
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
      { to: '/settings/about', label: 'আমাদের সম্পর্কে', perm: 'settings.manage', icon: Info },
      { to: '/settings/career', label: 'ক্যারিয়ার', perm: 'settings.manage', icon: Briefcase },
    ],
  },
  {
    id: 'admin',
    label: 'অ্যাডমিন',
    icon: ShieldCheck,
    items: [
      { to: '/messages', label: 'যোগাযোগ বার্তা', perm: 'contact.manage', icon: Mail },
      { to: '/applications', label: 'চাকরির আবেদন', perm: 'contact.manage', icon: Briefcase },
      { to: '/newsletter', label: 'নিউজলেটার', perm: 'contact.manage', icon: Send },
      { to: '/users', label: 'ব্যবহারকারী', perm: 'users.manage', icon: Users },
      { to: '/roles', label: 'রোল ও অনুমতি', perm: 'roles.manage', icon: ShieldCheck },
    ],
  },
]

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
const BN_MONTHS_FULL = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
]
const BN_MONTHS_SHORT = [
  'জানু',
  'ফেব',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
]
const BN_WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']

function bnDigits(input: string | number) {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)])
}

function todayLabels() {
  const now = new Date()
  const day = bnDigits(now.getDate())
  const year = bnDigits(now.getFullYear())
  const monthIdx = now.getMonth()
  return {
    full: `${day} ${BN_MONTHS_FULL[monthIdx]} ${year}, ${BN_WEEKDAYS[now.getDay()]}`,
    short: `${day} ${BN_MONTHS_SHORT[monthIdx]} ${year}`,
  }
}

function isActivePath(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(to + '/')
}

export default function Layout() {
  const location = useLocation()
  const { user, loading, authError, can, logout: doLogout, refresh: refreshUser } = useAuth()
  const liveStatus = useLiveStatus()
  const { isDark, toggleTheme } = useTheme()
  const toast = useToast()
  const [open, setOpen] = useState<Record<string, boolean>>({ content: true })
  const [navOpen, setNavOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  // Auto-expand the group that holds the active page.
  useEffect(() => {
    const group = GROUPS.find((g) => g.items.some((item) => isActivePath(location.pathname, item.to)))
    if (group) {
      setOpen((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }))
    }
  }, [location.pathname])

  // Close drawers/menus after navigating.
  useEffect(() => {
    setNavOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  // Escape closes the mobile drawer; lock page scroll and auto-close when resizing up.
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

  // Close the profile dropdown on outside click / Escape.
  useEffect(() => {
    if (!profileOpen) return
    function handlePointer(event: MouseEvent | TouchEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false)
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setProfileOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('touchstart', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('touchstart', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [profileOpen])

  // Keep the topbar/profile identity in sync when the signed-in account is
  // edited elsewhere (profile page, another tab, an admin).
  useLiveEvents(['user.updated'], (event) => {
    if (user && Number(event.payload.id) === Number(user.id)) void refreshUser()
  })

  async function handleLogout() {
    setProfileOpen(false)
    setNavOpen(false)
    try {
      await logout()
    } finally {
      toast.info('লগআউট হয়েছে।')
      doLogout()
    }
  }

  if (loading) return <div className="loading">লোড হচ্ছে…</div>
  if (authError) {
    return (
      <div className="login-wrap">
        <div className="login-card auth-error-card">
          <div className="flash flash-error">{authError}</div>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => void refreshUser()}
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    )
  }
  if (!user) return null

  const displayName = user.displayName || user.username
  const today = todayLabels()

  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.perm)),
  })).filter((group) => group.items.length > 0)

  return (
    <div className={`admin-shell${navOpen ? ' nav-open' : ''}`}>
      <div
        className={`sidebar-backdrop${navOpen ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setNavOpen(false)}
      />

      <aside id="admin-sidebar" className={`sidebar${navOpen ? ' is-open' : ''}`}>
        <div className="brand">
          <span className="brand-logo" aria-hidden="true">ফ</span>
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
            সাইট দেখুন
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

      <div className="content-shell">
        <header className="topbar">
          <div className="topbar-left">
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
            <div className="topbar-brand">
              <span className="topbar-brand-mark">ফোকাস</span>
              <span className="topbar-brand-sub">কক্সবাজার অ্যাডমিন</span>
            </div>
            <span className="topbar-title">অ্যাডমিন প্যানেল</span>
          </div>

          <div className="topbar-right">
            <span
              className={`live-pill is-${liveStatus}`}
              title={
                liveStatus === 'live'
                  ? 'লাইভ আপডেট সংযুক্ত — পরিবর্তন সঙ্গে সঙ্গে দেখা যাবে'
                  : liveStatus === 'connecting'
                    ? 'লাইভ আপডেটে সংযোগ হচ্ছে…'
                    : 'লাইভ আপডেট বিচ্ছিন্ন — আবার সংযোগের চেষ্টা চলছে'
              }
            >
              <span className="live-dot" aria-hidden="true" />
              <span className="live-text">
                {liveStatus === 'live' ? 'লাইভ' : liveStatus === 'connecting' ? 'সংযোগ…' : 'অফলাইন'}
              </span>
            </span>
            <span className="topbar-date" title={today.full}>
              <CalendarDays size={15} className="topbar-date-ic" />
              <span className="topbar-date-full">{today.full}</span>
              <span className="topbar-date-short">{today.short}</span>
            </span>

            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
              title={isDark ? 'লাইট মোডে যান' : 'ডার্ক মোডে যান'}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="profile-wrap" ref={profileRef}>
              <button
                type="button"
                className={`profile-btn${profileOpen ? ' is-open' : ''}`}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label={`প্রোফাইল মেনু — ${displayName}`}
                onClick={() => setProfileOpen((prev) => !prev)}
              >
                <UserAvatar name={displayName} src={user.avatar} />
                <span className="profile-meta">
                  <strong className="profile-name">{displayName}</strong>
                  <span className="profile-role">{user.roleName || 'কোনো রোল নেই'}</span>
                </span>
                <ChevronDown size={15} className="profile-chev" />
              </button>

              {profileOpen && (
                <div className="profile-menu" role="menu">
                  <div className="profile-menu-head">
                    <UserAvatar name={displayName} src={user.avatar} size="lg" />
                    <div className="profile-menu-id">
                      <strong>{displayName}</strong>
                      <span className="profile-username mono">@{user.username}</span>
                      <span className="profile-badge">{user.roleName || 'রোল নেই'}</span>
                    </div>
                  </div>
                  <div className="profile-menu-date">
                    <CalendarDays size={13} />
                    {today.full}
                  </div>
                  <div className="profile-menu-sep" />
                  <NavLink
                    to="/profile"
                    className="profile-menu-item"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                  >
                    <UserRound size={16} />
                    প্রোফাইল ও নিরাপত্তা
                  </NavLink>
                  <a
                    href={SITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-menu-item"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                  >
                    <ExternalLink size={16} />
                    সাইট দেখুন
                  </a>
                  <div className="profile-menu-sep" />
                  <button
                    type="button"
                    className="profile-menu-item is-danger"
                    role="menuitem"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    লগআউট
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="main">
          <Suspense
            fallback={
              <div className="skeleton-page" aria-busy="true" aria-label="লোড হচ্ছে">
                <div className="skeleton" style={{ height: 34, width: 210 }} />
                <div className="skeleton-grid">
                  <div className="skeleton" style={{ height: 92 }} />
                  <div className="skeleton" style={{ height: 92 }} />
                  <div className="skeleton" style={{ height: 92 }} />
                  <div className="skeleton" style={{ height: 92 }} />
                </div>
                <div className="skeleton" style={{ height: 240 }} />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
