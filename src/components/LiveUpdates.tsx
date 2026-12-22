'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Subscribes to the CMS public SSE stream (GET /api/events) and refreshes the
 * current route whenever a post, category or site setting changes. Together
 * with the backend's revalidation webhook this makes content updates appear
 * event-wise instead of waiting for the ISR timer.
 */

const LIVE_EVENTS = [
  'post.created',
  'post.updated',
  'post.trashed',
  'post.deleted',
  'category.created',
  'category.updated',
  'category.deleted',
  'settings.updated',
]

function eventsUrl() {
  const configured = (process.env.NEXT_PUBLIC_CMS_EVENTS_URL || '').replace(/\/+$/, '')
  if (configured) return configured
  if (typeof window === 'undefined') return ''
  const host = window.location.hostname
  if (host === 'localhost' || host === '127.0.0.1') {
    return 'http://127.0.0.1:8080/api/events'
  }
  return 'https://api.focuscoxsbazar.com/api/events'
}

export default function LiveUpdates() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined' || !('EventSource' in window)) return
    const url = eventsUrl()
    if (!url) return

    let timer: ReturnType<typeof setTimeout> | null = null
    let source: EventSource | null = null
    let stopped = false

    const scheduleRefresh = () => {
      if (stopped || timer) return
      timer = setTimeout(() => {
        timer = null
        if (!stopped) router.refresh()
      }, 1200)
    }

    const connect = () => {
      if (stopped) return
      source = new EventSource(url)
      for (const type of LIVE_EVENTS) {
        source.addEventListener(type, scheduleRefresh)
      }
      // EventSource reconnects on its own (the server closes the stream every
      // ~20s and sends `retry: 3000`); no manual loop needed.
      source.onerror = () => {
        if (stopped) return
        // If the browser gave up (e.g. CORS/404), recreate after a pause.
        if (source && source.readyState === EventSource.CLOSED) {
          source.close()
          source = null
          setTimeout(connect, 5000)
        }
      }
    }

    connect()

    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      source?.close()
    }
  }, [router])

  return null
}
