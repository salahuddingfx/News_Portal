'use client'

import { useState } from 'react'
import { Search, X } from 'lucide-react'

export function SearchModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('')

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="অনুসন্ধান"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md mx-4 bg-white dark:bg-[#121212] p-6 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold dark:text-white">অনুসন্ধান করুন</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 dark:text-gray-400 hover:text-white transition-colors"
            aria-label="বন্ধ করুন"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            window.location.href = `/search?q=${encodeURIComponent(query)}`
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <Search className="w-5 h-5 text-[#D12026]" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="অনুসন্ধান করুন..."
              className="block h-[38px] w-full pl-11 pr-8 text-md text-black border bg-gray-50 border-gray-300 focus:ring-transparent -mt-1 focus:border-gray-400 dark:bg-white dark:border-black dark:text-black dark:focus:border-black rounded-full placeholder-gray-300"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2 bg-[#D12026] text-white text-sm font-medium rounded-lg hover:bg-[#b01a1f] transition-colors"
          >
            খোঁজা
          </button>
        </form>
      </div>
    </div>
  )
}
