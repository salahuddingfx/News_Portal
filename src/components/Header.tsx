'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Search, ChevronDown } from 'lucide-react'
import { SearchModal } from './SearchModal'
import { MobileMenu } from './MobileMenu'
import { HamburgerIcon } from './HamburgerIcon'
import { ThemeToggle } from './ThemeToggle'
import { HeaderDate } from './HeaderDate'
import { NotificationBell } from './NotificationBell'
import { NAV_CATEGORIES, NAV_MORE } from '@/lib/data'
import { NOTIFICATIONS } from '@/lib/notificationData'
import { SITE_NAME } from '@/lib/site'

function normalizePath(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function Header() {
  const pathname = normalizePath(usePathname() || '/')
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileMenuCategory, setMobileMenuCategory] = useState<string | null>(null)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)

  const topLevelHrefs = new Set(NAV_CATEGORIES.map((cat) => normalizePath(cat.href)))

  const isCategoryActive = (cat: (typeof NAV_CATEGORIES)[number]) => {
    if (normalizePath(cat.href) === pathname) return true
    return cat.subcategories.some((sub) => {
      const href = normalizePath(`/topic/${encodeURIComponent(sub)}`)
      return href === pathname && !topLevelHrefs.has(href)
    })
  }

  const isMoreActive = NAV_MORE.some((item) => normalizePath(item.href) === pathname)

  useEffect(() => {
    setOpenDropdown(null)
  }, [pathname])

  useEffect(() => {
    if (!openDropdown) return

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenDropdown(null)
    }
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (!target?.closest('[data-nav-dropdown]')) setOpenDropdown(null)
    }

    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOnOutside)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOnOutside)
    }
  }, [openDropdown])

  const openMobileMenu = (category: string | null = null) => {
    setMobileMenuCategory(category)
    setOpenDropdown(null)
    setMobileMenuOpen(true)
  }

  const activateSubmenu = (cat: (typeof NAV_CATEGORIES)[number]) => {
    if (window.matchMedia('(max-width: 1023px)').matches) {
      openMobileMenu(cat.slug)
      return
    }
    setOpenDropdown((current) => (current === cat.slug ? null : cat.slug))
  }

  return (
    <>
      <div className="sticky top-0 z-50">
        <header className="bg-white dark:bg-[#121212] border-b border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="main-container">
            <div className="flex items-center justify-between gap-1 py-2 sm:h-[104px] sm:gap-2 sm:py-2.5">
              {/* Left: hamburger + search + date */}
              <div className="flex items-center gap-1.5 sm:gap-4 flex-1 min-w-0">
                <button
                  onClick={() => openMobileMenu()}
                  className="group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-black transition-all duration-300 hover:border-[#D12026]/50 hover:bg-[#D12026]/5 hover:text-[#D12026] active:scale-90 dark:border-gray-600 dark:text-white dark:hover:bg-white/5 dark:hover:text-[#ff7a7e]"
                  aria-label="মেনু খুলুন"
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-menu"
                >
                  <span
                    className="pointer-events-none absolute inset-0 rounded-lg bg-[#D12026]/10 opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                  <HamburgerIcon
                    open={mobileMenuOpen}
                    className="transition-transform duration-300 group-hover:rotate-6"
                  />
                </button>

                <div className="hidden lg:block">
                  <form action="/search" method="get" className="relative w-[300px]">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                      <Search className="h-5 w-5 text-[#D12026]" />
                    </div>
                    <input
                      type="text"
                      name="q"
                      placeholder="অনুসন্ধান করুন..."
                      className="block h-[38px] w-full pl-11 pr-8 text-[15px] text-black border bg-gray-50 border-gray-300 focus:outline-none focus:border-gray-400 dark:bg-white dark:border-black dark:text-black rounded-full placeholder-gray-300"
                    />
                  </form>
                  <HeaderDate />
                </div>
              </div>

              {/* Center: real logo */}
              <a href="/" className="shrink-0 flex items-center justify-center" aria-label={`${SITE_NAME} হোম`}>
                <Image
                  src="/media/logoLight.png"
                  alt={SITE_NAME}
                  width={220}
                  height={77}
                  priority
                  className="w-[140px] sm:w-[220px] h-auto dark:hidden"
                />
                <Image
                  src="/media/logoDark.png"
                  alt={SITE_NAME}
                  width={220}
                  height={77}
                  className="hidden dark:block w-[140px] sm:w-[220px] h-auto"
                />
              </a>

              {/* Right: converter + search icon + theme + notifications */}
              <div className="flex items-center justify-end gap-0.5 sm:gap-2 flex-1">
                <a
                  href="/converter"
                  className="hidden lg:block text-[15px] text-[#555555] dark:text-gray-300 hover:text-[#D12026] whitespace-nowrap"
                >
                  কনভার্টার
                </a>
                <button
                  onClick={() => setSearchOpen(true)}
                  className="lg:hidden p-1.5 sm:p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="অনুসন্ধান"
                >
                  <Search className="w-5 h-5" />
                </button>
                <ThemeToggle />
                <NotificationBell />
              </div>
            </div>
          </div>
        </header>

        {/* Category bar — same navigation on every screen size */}
        <div className="relative block h-10 bg-[#2F343F] lg:h-[38px]">
          <nav className="main-container h-full overflow-x-auto overflow-y-hidden scrollbar-hide lg:overflow-visible" aria-label="প্রধান মেনু">
            <ul className="flex h-full w-max items-center gap-0.5">
              {NAV_CATEGORIES.map((cat) => {
                const active = isCategoryActive(cat)
                return (
                  <li
                    key={cat.slug}
                    className="relative group h-full flex items-center shrink-0"
                    data-nav-dropdown
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <a
                      href={cat.href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-full items-center px-2.5 text-[13px] font-medium transition-colors whitespace-nowrap sm:px-3 xl:px-4 xl:text-[14px] ${
                        active
                          ? 'bg-[#D12026] text-white'
                          : 'text-gray-200 hover:bg-[#D12026] hover:text-white'
                      }`}
                    >
                      {cat.name}
                    </a>
                    {cat.subcategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => activateSubmenu(cat)}
                        className={`flex h-full min-w-[32px] items-center justify-center px-1.5 transition-colors ${
                          active
                            ? 'bg-[#D12026] text-white'
                            : 'text-gray-200 hover:bg-[#D12026] hover:text-white'
                        }`}
                        aria-label={`${cat.name} সাবমেনু`}
                        aria-expanded={openDropdown === cat.slug}
                        aria-haspopup="true"
                      >
                        <ChevronDown className="w-3 h-3 opacity-80" />
                      </button>
                    )}

                    {cat.subcategories.length > 0 && (
                      <div
                        className={`absolute left-0 top-full z-[60] transition-all duration-150 lg:group-hover:visible lg:group-hover:opacity-100 ${
                          openDropdown === cat.slug
                            ? 'visible opacity-100'
                            : 'invisible opacity-0'
                        }`}
                      >
                        <div className="min-w-[190px] bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-700 rounded-b-md shadow-xl py-2">
                          {cat.subcategories.map((sub) => (
                            <a
                              key={sub}
                              href={`/topic/${encodeURIComponent(sub)}`}
                              className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[#D12026] transition-colors"
                            >
                              {sub}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}

              {/* More dropdown — on touch screens open the full drawer */}
              <li
                className="relative group h-full flex items-center shrink-0"
                data-nav-dropdown
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (window.matchMedia('(max-width: 1023px)').matches) {
                      openMobileMenu()
                    } else {
                      setOpenDropdown((current) => (current === 'more' ? null : 'more'))
                    }
                  }}
                  className={`flex items-center gap-1 px-2.5 sm:px-3 xl:px-4 text-[13px] xl:text-[14px] font-medium h-full transition-colors whitespace-nowrap ${
                    isMoreActive
                      ? 'bg-[#D12026] text-white'
                      : 'text-gray-200 hover:text-white hover:bg-[#D12026]'
                  }`}
                  aria-haspopup="true"
                  aria-expanded={openDropdown === 'more'}
                >
                  আরও
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
                <div
                  className={`absolute right-0 top-full z-[60] transition-all duration-150 lg:group-hover:visible lg:group-hover:opacity-100 ${
                    openDropdown === 'more' ? 'visible opacity-100' : 'invisible opacity-0'
                  }`}
                >
                  <div className="min-w-[190px] bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-gray-700 rounded-b-md shadow-xl py-2">
                    {NAV_MORE.map((item) => (
                      <a
                        key={item.name}
                        href={item.href}
                        className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[#D12026] transition-colors"
                      >
                        {item.name}
                      </a>
                    ))}
                  </div>
                </div>
              </li>

              {/* Latest headline ticker */}
              {NOTIFICATIONS.length > 0 && (
                <li className="ml-auto hidden xl:flex min-w-0 max-w-[560px] items-center pl-4">
                  <span className="mr-2 shrink-0 rounded-sm bg-[#D12026] px-2 py-0.5 text-[11px] font-bold leading-none text-white">
                    সর্বশেষ
                  </span>
                  <a
                    href={`/article/${NOTIFICATIONS[0].id}`}
                    title={NOTIFICATIONS[0].title}
                    className="truncate text-[13px] text-gray-300 transition-colors hover:text-white"
                  >
                    {NOTIFICATIONS[0].title}
                  </a>
                </li>
              )}
            </ul>
          </nav>
          <div
            className="pointer-events-none absolute inset-y-0 right-0 z-[5] w-8 bg-gradient-to-l from-[#2F343F] to-transparent lg:hidden"
            aria-hidden="true"
          />
        </div>
      </div>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <MobileMenu
        isOpen={mobileMenuOpen}
        initialCategory={mobileMenuCategory}
        onToggle={() => {
          setMobileMenuOpen(false)
          setMobileMenuCategory(null)
        }}
      />
    </>
  )
}
