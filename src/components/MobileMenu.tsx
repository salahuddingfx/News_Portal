'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ChevronDown } from 'lucide-react'
import { HamburgerIcon } from './HamburgerIcon'
import { ThemeToggle } from './ThemeToggle'
import { useSiteSettings } from './SettingsProvider'

export function MobileMenu({
  isOpen,
  initialCategory = null,
  onToggle,
}: {
  isOpen: boolean
  initialCategory?: string | null
  onToggle: () => void
}) {
  const [openCat, setOpenCat] = useState<string | null>(null)
  const { brand, navCategories, navMore } = useSiteSettings()

  // Lock body scroll while the drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      setOpenCat(initialCategory)
    } else {
      document.body.style.overflow = ''
      setOpenCat(null)
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen, initialCategory])

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggle()
    }
    if (isOpen) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onToggle])

  const linkClass =
    'block px-4 py-3 rounded-lg text-base font-medium text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'

  return (
    <div
      className={`fixed inset-0 z-[100] ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onToggle}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        id="mobile-menu"
        className={`absolute top-0 left-0 h-full w-[85%] max-w-sm bg-white dark:bg-[#121212] shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="মোবাইল মেনু"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-800 shrink-0">
          <a href="/" className="flex items-center gap-2">
            <Image
              src={brand.logoLight}
              alt={brand.siteName}
              width={160}
              height={56}
              className="h-8 w-auto dark:hidden"
            />
            <Image
              src={brand.logoDark}
              alt={brand.siteName}
              width={160}
              height={56}
              className="hidden h-8 w-auto dark:block"
            />
          </a>
          <button
            onClick={onToggle}
            className="group flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 transition-all duration-300 hover:bg-gray-100 hover:text-[#D12026] active:scale-90 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-[#ff7a7e]"
            aria-label="বন্ধ করুন"
          >
            <HamburgerIcon
              open
              className="transition-transform duration-500 group-hover:rotate-90"
            />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <nav className="space-y-1">
            {navCategories.map((cat) => {
              const expanded = openCat === cat.slug
              return (
                <div key={cat.slug}>
                  <div className="flex items-center">
                    <a href={cat.href} className={`${linkClass} flex-1`}>
                      {cat.name}
                    </a>
                    <button
                      onClick={() => setOpenCat(expanded ? null : cat.slug)}
                      className={`p-2.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${
                        cat.subcategories.length === 0 ? 'invisible' : ''
                      }`}
                      aria-label={`${cat.name} সাবমেনু`}
                      aria-expanded={expanded}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                  {expanded && (
                    <div className="pl-4 pb-1 space-y-1">
                      {cat.subcategories.map((sub) => (
                        <a
                          key={sub}
                          href={`/topic/${encodeURIComponent(sub)}`}
                          className="block px-4 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[#D12026] transition-colors"
                        >
                          {sub}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 space-y-1">
            <p className="px-4 py-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              আরও
            </p>
            {navMore.map((item) => (
              <a key={item.name} href={item.href} className={linkClass}>
                {item.name}
              </a>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between shrink-0">
          <span className="text-sm text-gray-600 dark:text-gray-400">থিম পরিবর্তন</span>
          <ThemeToggle />
        </div>
      </aside>
    </div>
  )
}
