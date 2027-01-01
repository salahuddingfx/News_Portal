import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

export type ToastKind = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  kind: ToastKind
  text: string
}

interface ToastApi {
  show: (kind: ToastKind, text: string) => void
  success: (text: string) => void
  error: (text: string) => void
  info: (text: string) => void
}

const ToastContext = createContext<ToastApi>({
  show: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
})

export function useToast() {
  return useContext(ToastContext)
}

const DURATION: Record<ToastKind, number> = {
  success: 3600,
  info: 3600,
  error: 6000,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const show = useCallback(
    (kind: ToastKind, text: string) => {
      const message = (text || '').trim()
      if (!message) return
      const id = ++nextId.current
      setItems((prev) => [...prev.slice(-3), { id, kind, text: message }])
      window.setTimeout(() => dismiss(id), DURATION[kind])
    },
    [dismiss]
  )

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (text: string) => show('success', text),
      error: (text: string) => show('error', text),
      info: (text: string) => show('info', text),
    }),
    [show]
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="false">
        {items.map((item) => {
          const Icon =
            item.kind === 'success' ? CheckCircle2 : item.kind === 'error' ? AlertCircle : Info
          return (
            <div
              key={item.id}
              className={`toast toast-${item.kind}`}
              role={item.kind === 'error' ? 'alert' : 'status'}
            >
              <span className="toast-ic" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="toast-text">{item.text}</span>
              <button
                type="button"
                className="toast-close"
                aria-label="বন্ধ করুন"
                onClick={() => dismiss(item.id)}
              >
                <X size={15} />
              </button>
              <span
                className="toast-bar"
                style={{ animationDuration: `${DURATION[item.kind]}ms` }}
                aria-hidden="true"
              />
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
