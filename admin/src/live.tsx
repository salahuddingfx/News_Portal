import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { API_BASE, getToken } from './api'
import { useAuth } from './auth'

/**
 * Live updates over Server-Sent Events.
 *
 * The admin panel keeps one authenticated SSE connection
 * (`GET /api/admin/events`, read with fetch() so the Bearer token travels in
 * the Authorization header). Pages subscribe to the event types they care
 * about and simply reload their data — no polling, no manual refresh.
 *
 * The backend intentionally ends each stream after ~20s so PHP workers are
 * never held forever; this client reconnects automatically and catches up
 * from the last seen event id (`?since=<id>`).
 */

export interface LiveEvent {
  id: number
  type: string
  entity: string
  entityId: string
  payload: Record<string, unknown>
  at: string
}

export type LiveStatus = 'connecting' | 'live' | 'offline'

type Listener = {
  types: string[]
  cb: (event: LiveEvent) => void
}

interface LiveContextValue {
  status: LiveStatus
  subscribe: (types: string[], cb: (event: LiveEvent) => void) => () => void
}

const LiveContext = createContext<LiveContextValue | null>(null)

function matchesType(type: string, wanted: string[]) {
  for (const item of wanted) {
    if (item === '*') return true
    if (item.endsWith('.*')) {
      if (type.startsWith(item.slice(0, -1))) return true
    } else if (type === item) {
      return true
    }
  }
  return false
}

export function LiveProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const authed = !!user
  const [status, setStatus] = useState<LiveStatus>('connecting')
  const listenersRef = useRef<Map<number, Listener>>(new Map())
  const nextKeyRef = useRef(1)

  const subscribe = useCallback((types: string[], cb: (event: LiveEvent) => void) => {
    const key = nextKeyRef.current++
    listenersRef.current.set(key, { types, cb })
    return () => {
      listenersRef.current.delete(key)
    }
  }, [])

  useEffect(() => {
    // Wait until the session check (/api/admin/me) has succeeded before the
    // long-lived SSE stream opens. On page reload this keeps the auth check
    // from competing with a held PHP worker, and the short delay lets the
    // first page data load cleanly before the stream starts.
    if (!authed) {
      setStatus('offline')
      return
    }
    let stopped = false
    let controller: AbortController | null = null
    let startTimer: ReturnType<typeof setTimeout> | null = null
    let retryTimer: ReturnType<typeof setTimeout> | null = null
    let lastId = 0

    function dispatch(evt: LiveEvent) {
      // Copy first: a listener may unsubscribe while we iterate.
      for (const listener of Array.from(listenersRef.current.values())) {
        if (matchesType(evt.type, listener.types)) {
          try {
            listener.cb(evt)
          } catch {
            /* listener errors must not break the stream */
          }
        }
      }
    }

    async function connect() {
      if (stopped) return
      const token = getToken()
      if (!token) {
        setStatus('offline')
        return
      }
      controller = new AbortController()
      let failed = false
      try {
        const res = await fetch(`${API_BASE}/api/admin/events?since=${lastId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'text/event-stream',
            'Cache-Control': 'no-cache',
          },
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok || !res.body) {
          failed = true
          throw new Error(`লাইভ স্ট্রিম সংযোগ ব্যর্থ (${res.status})`)
        }
        setStatus('live')
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        while (!stopped) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let idx = buffer.indexOf('\n\n')
          while (idx >= 0) {
            const raw = buffer.slice(0, idx)
            buffer = buffer.slice(idx + 2)
            idx = buffer.indexOf('\n\n')
            let id = 0
            let event = ''
            let data = ''
            for (const line of raw.split('\n')) {
              if (!line || line.startsWith(':')) continue
              if (line.startsWith('id:')) {
                const parsedId = Number(line.slice(3).trim())
                if (Number.isFinite(parsedId) && parsedId > 0) id = parsedId
              } else if (line.startsWith('event:')) {
                event = line.slice(6).trim()
              } else if (line.startsWith('data:')) {
                data += line.slice(5).trim()
              }
            }
            if (id > lastId) lastId = id
            if (!event || event === 'close' || !data) continue
            try {
              const payload = JSON.parse(data) as LiveEvent
              if (payload && typeof payload.type === 'string') dispatch(payload)
            } catch {
              /* ignore malformed frames */
            }
          }
        }
      } catch {
        if (!stopped && !controller?.signal.aborted) failed = true
      } finally {
        if (!stopped) {
          if (failed) setStatus('offline')
          retryTimer = setTimeout(() => {
            void connect()
          }, failed ? 2500 : 500)
        }
      }
    }

    setStatus('connecting')
    startTimer = setTimeout(() => {
      void connect()
    }, 600)
    return () => {
      stopped = true
      if (startTimer) clearTimeout(startTimer)
      controller?.abort()
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [authed])

  const value = useMemo<LiveContextValue>(() => ({ status, subscribe }), [status, subscribe])

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
}

function useLiveContext(): LiveContextValue | null {
  return useContext(LiveContext)
}

/** Current SSE connection status (shown as the topbar live pill). */
export function useLiveStatus(): LiveStatus {
  return useLiveContext()?.status ?? 'offline'
}

/**
 * Run `handler` whenever the server emits one of `types`.
 * Supports exact types (`post.updated`), wildcard prefixes (`post.*`) and `*`.
 */
export function useLiveEvents(
  types: string[],
  handler: (event: LiveEvent) => void,
  enabled = true
) {
  const ctx = useLiveContext()
  const subscribe = ctx?.subscribe
  const handlerRef = useRef(handler)
  handlerRef.current = handler
  const key = types.join('|')

  useEffect(() => {
    if (!subscribe || !enabled || !key) return
    const wanted = key.split('|').filter(Boolean)
    return subscribe(wanted, (event) => handlerRef.current(event))
  }, [subscribe, key, enabled])
}
