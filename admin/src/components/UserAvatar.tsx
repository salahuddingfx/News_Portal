import { publicImageUrl } from '../api'

interface UserAvatarProps {
  name: string
  /** Stored avatar path/URL ('' or undefined = initial). */
  src?: string
  size?: 'md' | 'lg' | 'xl'
  className?: string
}

/** Circular admin user photo with a Bengali initial fallback. */
export default function UserAvatar({ name, src, size = 'md', className = '' }: UserAvatarProps) {
  const display = (name || '').trim()
  const initial = Array.from(display)[0] || 'অ'
  const url = src ? publicImageUrl(src) : ''
  const sizeClass = size === 'lg' ? ' profile-avatar-lg' : size === 'xl' ? ' profile-avatar-xl' : ''
  return (
    <span
      className={`profile-avatar${sizeClass}${url ? ' has-image' : ''}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      {url ? <img src={url} alt="" loading="lazy" /> : initial}
    </span>
  )
}
