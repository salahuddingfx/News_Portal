import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  required?: boolean
  autoFocus?: boolean
}

/** Password input with a show/hide (eye) toggle button. */
export default function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  autoFocus,
}: Props) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={`pw-wrap${value ? ' has-value' : ''}`}>
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? ' '}
        autoComplete={autoComplete}
        required={required}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        className="pw-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান'}
        aria-pressed={visible}
        title={visible ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান'}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
}
