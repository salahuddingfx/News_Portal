import { useRef, useState, type DragEvent } from 'react'
import { uploadFileWithProgress } from '../api'
import { MAX_UPLOAD_MB } from '../uploadLimits'
import UserAvatar from './UserAvatar'

interface AvatarUploaderProps {
  /** Display name used for the initial fallback preview. */
  name: string
  /** Current avatar path/URL ('' = no photo). */
  value: string
  onChange: (url: string) => void
  label?: string
  maxMB?: number
}

/** Round live preview + upload/remove controls for a user's profile photo. */
export default function AvatarUploader({
  name,
  value,
  onChange,
  label = 'প্রোফাইল ছবি',
  maxMB = MAX_UPLOAD_MB,
}: AvatarUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [error, setError] = useState('')

  async function upload(file: File | null | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('শুধু ছবির ফাইল (JPG, PNG, WEBP, GIF) আপলোড করা যাবে।')
      return
    }
    if (file.size > maxMB * 1024 * 1024) {
      setError(`ছবির আকার সর্বোচ্চ ${maxMB} MB হতে পারবে।`)
      return
    }
    setError('')
    setBusy(true)
    setPercent(0)
    try {
      const url = await uploadFileWithProgress(file, setPercent)
      onChange(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে।')
    } finally {
      setBusy(false)
    }
  }

  function openPicker() {
    if (!busy) inputRef.current?.click()
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragOver(false)
    upload(event.dataTransfer.files?.[0])
  }

  return (
    <div
      className={`avatar-upload${dragOver ? ' is-drag' : ''}${busy ? ' is-busy' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        className="fu-input"
        type="file"
        accept="image/*"
        onChange={(event) => {
          upload(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <div className="avatar-upload-preview">
        <UserAvatar name={name} src={value} size="xl" />
      </div>
      <div className="avatar-upload-control">
        <span className="avatar-upload-label">{label}</span>
        <span className="avatar-upload-hint">
          {busy
            ? `আপলোড হচ্ছে… ${percent}%`
            : value
              ? 'নতুন ছবি দিলে এটি বদলে যাবে'
              : `ছবি টেনে আনুন বা বাছুন — সর্বোচ্চ ${maxMB} MB`}
        </span>
        {busy ? (
          <div className="fu-bar avatar-upload-bar">
            <div className="fu-bar-fill" style={{ width: `${percent}%` }} />
          </div>
        ) : (
          <div className="avatar-upload-actions">
            <button type="button" className="btn" onClick={openPicker}>
              {value ? 'ছবি বদলান' : 'ছবি বাছুন'}
            </button>
            {value && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setError('')
                  onChange('')
                }}
              >
                মুছুন
              </button>
            )}
          </div>
        )}
        {error && <span className="fu-err">{error}</span>}
      </div>
    </div>
  )
}
