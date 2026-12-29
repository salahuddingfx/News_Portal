'use client'

import { useEffect } from 'react'

/**
 * Polite production-only deterrent against casual DevTools inspection
 * (blocks right-click context menu and common inspect shortcuts).
 */
export function DevToolsGuard() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase()
      const ctrlOrCmd = e.ctrlKey || e.metaKey
      if (
        key === 'F12' ||
        (ctrlOrCmd && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
        (e.metaKey && e.altKey && (key === 'I' || key === 'J' || key === 'C' || key === 'U')) ||
        (ctrlOrCmd && key === 'U')
      ) {
        e.preventDefault()
      }
    }

    document.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return null
}
