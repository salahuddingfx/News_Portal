'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Bell, ChevronRight, X } from 'lucide-react'
import { NOTIFICATIONS, type NotificationItem } from '@/lib/notificationData'

export function NotificationBell({
  notifications = NOTIFICATIONS,
}: {
  notifications?: NotificationItem[]
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-lg p-1.5 text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 sm:p-2"
        aria-label="নোটিফিকেশন"
        aria-haspopup="true"
        aria-expanded={open}
        title="নোটিফিকেশন"
      >
        <Bell className="h-5 w-5" />
        {notifications.length > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D12026] px-1 text-[10px] font-bold leading-none text-white">
            {notifications.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-[70] mt-2 w-[320px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-[#1a1a1a]"
          role="dialog"
          aria-label="নোটিফিকেশন"
        >
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <div>
              <p className="text-[15px] font-bold text-[#121212] dark:text-white">নোটিফিকেশন</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                সর্বশেষ {notifications.length}টি খবর
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              aria-label="নোটিফিকেশন বন্ধ করুন"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[360px] overflow-y-auto">
            {notifications.map((story) => (
              <a
                key={story.id}
                href={`/article/${story.id}`}
                onClick={() => setOpen(false)}
                className="flex gap-3 border-b border-gray-100 px-4 py-3 transition-colors last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/60"
              >
                <Image
                  src={story.image}
                  alt=""
                  width={56}
                  height={56}
                  sizes="56px"
                  className="h-14 w-14 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#121212] dark:text-white">
                    {story.title}
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{story.time}</p>
                </div>
              </a>
            ))}
          </div>

          <a
            href="/topic/সব খবর"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 border-t border-gray-100 px-4 py-3 text-sm font-semibold text-[#D12026] transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/60"
          >
            সব খবর দেখুন
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      )}
    </div>
  )
}
