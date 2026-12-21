import type { ReactNode } from 'react'

interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  children?: ReactNode
  className?: string
  ariaLabel?: string
  disabled?: boolean
}

/**
 * Fully custom checkbox with an animated hand-drawn style checkmark.
 * The native input stays in the DOM (visually hidden) for keyboard and
 * screen-reader accessibility, while the visible box is styled in CSS.
 */
export default function Checkbox({
  checked,
  onChange,
  children,
  className = '',
  ariaLabel,
  disabled = false,
}: CheckboxProps) {
  return (
    <label
      className={`cb${checked ? ' is-checked' : ''}${disabled ? ' is-disabled' : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      <input
        type="checkbox"
        className="cb-input"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="cb-box" aria-hidden="true">
        <svg className="cb-mark" viewBox="0 0 16 16" focusable="false">
          <path
            d="M3.1 8.3l3.1 3.2 6.7-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {children !== undefined && children !== null && <span className="cb-text">{children}</span>}
    </label>
  )
}
