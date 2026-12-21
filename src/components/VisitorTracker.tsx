'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Sends one anonymous page-view beacon per route change to `/api/track`
 * (which enriches it with edge geo headers and forwards it to the CMS API).
 * Views are counted server-side; no cookies or raw IPs are stored.
 */
export function VisitorTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || pathname.startsWith('/api') || pathname.startsWith('/_next')) return

    const payload = JSON.stringify({
      path: pathname,
      referrer: typeof document !== 'undefined' ? document.referrer : '',
    })
    const url = '/api/track'

    // `sendBeacon` survives quick navigations/close; fall back to fetch.
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' })
      if (navigator.sendBeacon(url, blob)) return
    }
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {
      /* analytics must never break the page */
    })
  }, [pathname])

  return null
}
