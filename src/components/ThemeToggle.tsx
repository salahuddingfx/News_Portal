'use client'

import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    const stored = localStorage.getItem('theme') as 'light' | 'dark' | null
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const initial = stored || (prefersDark ? 'dark' : 'light')
    setTheme(initial)
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(initial)
    if (initial === 'light' || initial === 'dark' || !stored) {
      document.documentElement.style.colorScheme = initial
    }
  }, [])

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(newTheme)
    document.documentElement.style.colorScheme = newTheme
  }

  return (
    <button
      onClick={toggleTheme}
      className="group relative overflow-hidden rounded-lg bg-gray-100 p-1.5 text-black transition-all duration-300 hover:bg-gray-200 active:scale-90 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700 sm:p-2"
      aria-label="থিম পরিবর্তন করুন"
      aria-pressed={theme === 'dark'}
      title="থিম পরিবর্তন করুন"
    >
      <span
        className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-br from-[#D12026]/15 via-transparent to-[#2F343F]/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />
      <span className="relative block h-5 w-5">
        <Sun
          className={`absolute inset-0 h-5 w-5 transition-all duration-500 ease-out motion-reduce:transition-none ${
            theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
          }`}
        />
        <Moon
          className={`absolute inset-0 h-5 w-5 transition-all duration-500 ease-out motion-reduce:transition-none ${
            theme === 'light' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'
          }`}
        />
      </span>
      <span
        className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-transparent transition-all duration-300 group-hover:ring-[#D12026]/30"
        aria-hidden="true"
      />
    </button>
  )
}
