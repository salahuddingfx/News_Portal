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

/**
 * `url` is computed on the server from the runtime CMS_API_URL (see
 * src/app/layout.tsx) and passed down as a prop, so the client bundle never
 * hardcodes localhost or a build-time API origin.
 */
export default function LiveUpdates({ url = '' }: { url?: string }) {
  const router = useRouter()
  const eventsUrl = url.trim()

  useEffect(() => {
    if (!eventsUrl || typeof window === 'undefined' || !('EventSource' in window)) return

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
      source = new EventSource(eventsUrl)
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
  }, [router, eventsUrl])

  return null
}
