import type { ReactNode } from 'react'

interface FloatingFieldProps {
  label: ReactNode
  children: ReactNode
  className?: string
}

/**
 * Outlined input wrapper with a Material-style floating label.
 * The label sits inside the empty control and floats onto the top border on
 * focus/fill (CSS handles the state via placeholder-shown / focus-within).
 */
export default function FloatingField({ label, children, className = '' }: FloatingFieldProps) {
  return (
    <label className={`fl-field${className ? ` ${className}` : ''}`}>
      {children}
      <span className="fl-label">{label}</span>
    </label>
  )
}
