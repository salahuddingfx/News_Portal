import { useRef, useState, type DragEvent } from 'react'
import { ImagePlus } from 'lucide-react'
import { uploadFileWithProgress, publicImageUrl } from '../api'
import { MAX_UPLOAD_MB } from '../uploadLimits'

interface FileUploaderProps {
  /** Current image URL ('' = কিছু নেই)। */
  value?: string
  /** Instant upload: আপলোড শেষে সার্ভারের URL ('' মানে মুছে ফেলা)। */
  onChange: (url: string) => void
  label?: string
  hint?: string
  /** ছোট রূপ — টেবিল সেলের জন্য। */
  compact?: boolean
  /** মুছুন বোতাম দেখাতে এবং মুছলে কলব্যাক দিতে। */
  onRemove?: () => void
  /** সর্বোচ্চ ফাইল সাইজ (MB)। */
  maxMB?: number
  /** প্রিভিউ বাক্সের ব্যাকগ্রাউন্ড (ডার্ক লোগোর জন্য '#111')। */
  previewBg?: string
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function baseName(url: string) {
  const last = url.split('/').pop() || url
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}

/**
 * Drag-and-drop / click-to-browse image uploader with instant upload,
 * progress bar, preview and remove. Used by the post form, settings
 * (logos, ads) and the reorderable list editor (team photos …).
 */
export function FileUploader({
  value = '',
  onChange,
  label,
  hint,
  compact = false,
  onRemove,
  maxMB = MAX_UPLOAD_MB,
  previewBg,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [error, setError] = useState('')
  const [picked, setPicked] = useState<{ name: string; size: number } | null>(null)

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
    setPicked({ name: file.name, size: file.size })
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

  const dragProps = {
    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setDragOver(true)
    },
    onDragLeave: () => setDragOver(false),
    onDrop,
  }

  return (
    <div className={`fu${compact ? ' fu-compact' : ''}`}>
      {label && <span className="fu-label">{label}</span>}

      <input
        ref={inputRef}
        className="fu-input"
        type="file"
        accept="image/*"
        onChange={(event) => {
          upload(event.target.files?.[0])
          // একই ফাইল আবার বাছলেও change ইভেন্ট আসবে
          event.target.value = ''
        }}
      />

      {busy ? (
        <div className="fu-zone is-busy">
          <span className="fu-main">{picked?.name}</span>
          <div className="fu-bar">
            <div className="fu-bar-fill" style={{ width: `${percent}%` }} />
          </div>
          <span className="fu-sub">
            আপলোড হচ্ছে… {percent}% {picked && percent < 100 ? `(${formatSize(picked.size)})` : ''}
          </span>
        </div>
      ) : value ? (
        <div className={`fu-preview${dragOver ? ' is-drag' : ''}`} {...dragProps}>
          <img
            src={publicImageUrl(value)}
            alt=""
            style={previewBg ? { background: previewBg } : undefined}
            onClick={openPicker}
            title="বদলাতে নতুন ছবি বাছুন"
          />
          <span className="fu-meta">
            <span className="fu-name" title={value}>
              {baseName(value)}
            </span>
            {!compact && <span className="fu-sub">নতুন ছবি বাছলে এটি বদলে যাবে</span>}
          </span>
          <span className="fu-actions">
            <button type="button" className="btn" onClick={openPicker}>
              বাছুন…
            </button>
            {onRemove && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setError('')
                  onRemove()
                }}
              >
                মুছুন
              </button>
            )}
          </span>
        </div>
      ) : (
        <div
          className={`fu-zone${dragOver ? ' is-drag' : ''}`}
          onClick={openPicker}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              openPicker()
            }
          }}
          role="button"
          tabIndex={0}
          {...dragProps}
        >
          <span className="fu-main">
            <ImagePlus size={compact ? 15 : 18} aria-hidden="true" />
            ছবি টেনে আনুন বা ক্লিক করে বেছে নিন
          </span>
          <span className="fu-sub">JPG, PNG, WEBP, GIF — সর্বোচ্চ {maxMB} MB</span>
        </div>
      )}

      {error && <span className="fu-err">{error}</span>}
      {hint && !error && <span className="fu-hint">{hint}</span>}
    </div>
  )
}
