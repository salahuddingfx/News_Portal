import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
  X,
} from 'lucide-react'
import { API_BASE, publicImageUrl, SITE_URL, uploadFileWithProgress } from '../api'
import { MAX_UPLOAD_MB } from '../uploadLimits'
import FloatingField from './FloatingField'
import '../editor.css'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

const MIN_FONT = 10
const MAX_FONT = 56
const DEFAULT_FONT = 16

/* --------------------------- media url conversion --------------------------- */

function hostIsOurs(host: string): boolean {
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) return true
  return [API_BASE, SITE_URL].some((base) => {
    if (!base) return false
    try {
      return new URL(base).host.toLowerCase() === host.toLowerCase()
    } catch {
      return false
    }
  })
}

/** Convert a stored `/uploads/…` (or old API URL) to a stored relative path. */
function toStoredMediaUrl(url: string): string {
  const raw = url.trim()
  if (!raw) return raw
  if (raw.startsWith('/uploads/') || raw.startsWith('/media/')) return raw
  const uploadsIdx = raw.indexOf('/uploads/')
  if (uploadsIdx > 0 && /^https?:\/\//i.test(raw)) {
    const host = raw.slice(0, uploadsIdx).replace(/^https?:\/\//i, '')
    if (hostIsOurs(host)) return raw.slice(uploadsIdx)
  }
  if (raw.includes('/media/')) {
    const mediaIdx = raw.indexOf('/media/')
    const prefix = raw.slice(0, mediaIdx)
    const match = /^https?:\/\/([^/]+)/i.exec(prefix)
    if (match && hostIsOurs(match[1])) return raw.slice(mediaIdx)
  }
  return raw
}

/** Convert a stored path to the URL the browser can actually preview. */
function toPreviewMediaUrl(url: string): string {
  const stored = toStoredMediaUrl(url)
  if (stored.startsWith('/uploads/') || stored.startsWith('/media/')) return publicImageUrl(stored)
  return stored
}

function mapImageSources(html: string, fn: (url: string) => string): string {
  return html.replace(
    /(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi,
    (_whole, prefix: string, quote: string, url: string) => `${prefix}${quote}${fn(url)}${quote}`
  )
}

const toEditorHtml = (html: string) => mapImageSources(html || '', toPreviewMediaUrl)
const fromEditorHtml = (html: string) => mapImageSources(html || '', toStoredMediaUrl)

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeAttr(value: string) {
  return escapeHtml(value).replace(/'/g, '&#39;')
}

/* ------------------------------- paste clean ------------------------------- */

const PASTE_ALLOWED = new Set([
  'P', 'BR', 'STRONG', 'EM', 'U', 'S', 'H2', 'H3', 'H4',
  'BLOCKQUOTE', 'UL', 'OL', 'LI', 'A', 'CODE', 'PRE', 'HR',
])

function cleanPastedNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent || '')
  if (node.nodeType !== Node.ELEMENT_NODE) return ''

  const el = node as HTMLElement
  const tag = el.tagName.toUpperCase()
  // Images always go through the backend upload button — never paste remote ones.
  if (tag === 'IMG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'META' ||
      tag === 'LINK' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
    return ''
  }

  const children = Array.from(el.childNodes).map(cleanPastedNode).join('')
  const alias: Record<string, string> = {
    B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', STRIKE: 's', S: 's',
  }

  if (!PASTE_ALLOWED.has(tag)) return children
  if (tag === 'BR' || tag === 'HR') return `<${tag.toLowerCase()}>`
  if (tag === 'A') {
    const href = el.getAttribute('href') || ''
    if (/^(https?:|mailto:|\/)/i.test(href)) {
      return `<a href="${escapeAttr(href)}">${children}</a>`
    }
    return children
  }
  const outTag = alias[tag] || tag.toLowerCase()
  return `<${outTag}>${children}</${outTag}>`
}

function sanitizePastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return Array.from(doc.body.childNodes).map(cleanPastedNode).join('')
}

/* --------------------------------- toolbar -------------------------------- */

function ToolButton({
  title,
  active,
  disabled,
  onClick,
  children,
}: {
  title: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={`rte-btn${active ? ' is-active' : ''}`}
      title={title}
      aria-label={title}
      aria-pressed={active || false}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/* --------------------------------- editor --------------------------------- */

const EMPTY_ACTIVE = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  ul: false,
  ol: false,
  align: 'left',
  block: 'p',
}

interface LinkDialogState {
  open: boolean
  href: string
  text: string
}

const CLOSED_LINK_DIALOG: LinkDialogState = { open: false, href: '', text: '' }

export default function RichTextEditor({ value, onChange, placeholder }: Props) {
  const editorRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const savedRangeRef = useRef<Range | null>(null)
  const lastHtmlRef = useRef('')

  const [sourceMode, setSourceMode] = useState(false)
  const [sourceHtml, setSourceHtml] = useState(value || '')
  const [uploadPct, setUploadPct] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [active, setActive] = useState(EMPTY_ACTIVE)
  const [fullscreen, setFullscreen] = useState(false)
  const [linkDialog, setLinkDialog] = useState<LinkDialogState>(CLOSED_LINK_DIALOG)

  const uploading = uploadPct !== null

  // Push external changes into the WYSIWYG DOM without disturbing typing.
  useEffect(() => {
    if (sourceMode) {
      if ((value || '') !== lastHtmlRef.current) {
        setSourceHtml(value || '')
        lastHtmlRef.current = value || ''
      }
      return
    }
    const el = editorRef.current
    if (!el) return
    const stored = value || ''
    if (el.innerHTML === '' || stored !== lastHtmlRef.current) {
      const editorHtml = toEditorHtml(stored)
      if (el.innerHTML !== editorHtml) el.innerHTML = editorHtml
      lastHtmlRef.current = stored
    }
  }, [value, sourceMode])

  // Lock page scroll while fullscreen and allow Escape to exit it.
  useEffect(() => {
    if (!fullscreen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !linkDialog.open) setFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [fullscreen, linkDialog.open])

  // Close the link dialog with Escape.
  useEffect(() => {
    if (!linkDialog.open) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setLinkDialog(CLOSED_LINK_DIALOG)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [linkDialog.open])

  const emitFromEditor = useCallback(() => {
    const el = editorRef.current
    if (!el) return
    const stored = fromEditorHtml(el.innerHTML)
    lastHtmlRef.current = stored
    onChange(stored)
  }, [onChange])

  const wordCount = useMemo(() => {
    const plain = (value || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .trim()
    if (!plain) return 0
    return plain.split(/\s+/).filter(Boolean).length
  }, [value])

  function saveSelection() {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    if (editorRef.current?.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange()
    }
  }

  function restoreSelection() {
    const el = editorRef.current
    if (!el) return
    el.focus()
    const sel = window.getSelection()
    if (!sel) return
    const saved = savedRangeRef.current
    if (saved && el.contains(saved.commonAncestorContainer)) {
      sel.removeAllRanges()
      sel.addRange(saved)
      return
    }
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    sel.removeAllRanges()
    sel.addRange(range)
  }

  function focusKeepingSelection() {
    const el = editorRef.current
    if (!el) return
    const sel = window.getSelection()
    if (!sel || !sel.anchorNode || !el.contains(sel.anchorNode)) {
      restoreSelection()
    } else {
      el.focus()
    }
  }

  const updateActive = useCallback(() => {
    const el = editorRef.current
    const sel = window.getSelection()
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return
    const state = (cmd: string) => {
      try {
        return document.queryCommandState(cmd)
      } catch {
        return false
      }
    }
    let block = 'p'
    try {
      block = String(document.queryCommandValue('formatBlock') || 'p')
    } catch {
      /* ignore */
    }
    block = block.replace(/[<>]/g, '').toLowerCase()
    if (block === 'div' || !block) block = 'p'
    if (!['p', 'h2', 'h3', 'blockquote'].includes(block)) block = 'p'
    const align = state('justifyCenter')
      ? 'center'
      : state('justifyRight')
        ? 'right'
        : state('justifyFull')
          ? 'justify'
          : 'left'
    setActive({
      bold: state('bold'),
      italic: state('italic'),
      underline: state('underline'),
      strike: state('strikeThrough'),
      ul: state('insertUnorderedList'),
      ol: state('insertOrderedList'),
      align,
      block,
    })
  }, [])

  useEffect(() => {
    document.addEventListener('selectionchange', updateActive)
    return () => document.removeEventListener('selectionchange', updateActive)
  }, [updateActive])

  function exec(command: string, arg?: string) {
    if (sourceMode) return
    focusKeepingSelection()
    document.execCommand('styleWithCSS', false, 'false')
    document.execCommand(command, false, arg)
    emitFromEditor()
    updateActive()
  }

  function setBlock(tag: string) {
    if (sourceMode) return
    restoreSelection()
    document.execCommand('styleWithCSS', false, 'false')
    document.execCommand('formatBlock', false, `<${tag}>`)
    emitFromEditor()
    updateActive()
  }

  function currentFontPx(): number {
    const el = editorRef.current
    if (!el) return DEFAULT_FONT
    const sel = window.getSelection()
    let node: Node | null = sel?.anchorNode ?? null
    while (node && node !== el) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const size = parseFloat(window.getComputedStyle(node as Element).fontSize)
        if (size) return size
      } else if (node.parentElement) {
        const size = parseFloat(window.getComputedStyle(node.parentElement).fontSize)
        if (size) return size
      }
      node = node.parentNode
    }
    return parseFloat(window.getComputedStyle(el).fontSize) || DEFAULT_FONT
  }

  function changeFontSize(delta: number) {
    const el = editorRef.current
    if (!el || sourceMode) return
    focusKeepingSelection()
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const next = Math.max(MIN_FONT, Math.min(MAX_FONT, Math.round(currentFontPx() + delta)))
    document.execCommand('styleWithCSS', false, 'false')
    document.execCommand('fontSize', false, '7')
    el.querySelectorAll('font[size="7"]').forEach((font) => {
      font.removeAttribute('size')
      ;(font as HTMLElement).style.fontSize = `${next}px`
    })
    emitFromEditor()
  }

  function openLinkDialog() {
    if (sourceMode) return
    saveSelection()
    const selected = window.getSelection()?.toString() || ''
    setLinkDialog({ open: true, href: 'https://', text: selected })
  }

  function submitLink(event: FormEvent) {
    event.preventDefault()
    const rawHref = linkDialog.href.trim()
    if (!rawHref || rawHref === 'https://') return
    const href = /^(https?:|mailto:|\/)/i.test(rawHref)
      ? rawHref
      : `https://${rawHref.replace(/^\/+/, '')}`
    const label = linkDialog.text.trim() || href
    restoreSelection()
    document.execCommand(
      'insertHTML',
      false,
      `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`
    )
    emitFromEditor()
    setLinkDialog(CLOSED_LINK_DIALOG)
  }

  function pickImage() {
    if (sourceMode || uploading) return
    saveSelection()
    fileInputRef.current?.click()
  }

  async function handleImageFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('শুধু ছবির ফাইল (JPG, PNG, WEBP, GIF) আপলোড করা যাবে।')
      return
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setError(`ছবির আকার সর্বোচ্চ ${MAX_UPLOAD_MB} MB হতে পারবে।`)
      return
    }
    setError('')
    setUploadPct(0)
    try {
      const url = await uploadFileWithProgress(file, (pct) => setUploadPct(pct))
      const storedUrl = toStoredMediaUrl(url)
      const preview = toPreviewMediaUrl(storedUrl)
      const alt = file.name.replace(/\.[^.]+$/, '').trim() || 'ছবি'
      restoreSelection()
      document.execCommand(
        'insertHTML',
        false,
        `<figure><img src="${escapeAttr(preview)}" alt="${escapeAttr(alt)}" loading="lazy"></figure><p><br></p>`
      )
      emitFromEditor()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি আপলোড ব্যর্থ হয়েছে।')
    } finally {
      setUploadPct(null)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'b') {
      event.preventDefault()
      exec('bold')
    } else if (key === 'i') {
      event.preventDefault()
      exec('italic')
    } else if (key === 'u') {
      event.preventDefault()
      exec('underline')
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const html = event.clipboardData.getData('text/html')
    const text = event.clipboardData.getData('text/plain')
    event.preventDefault()
    if (html) {
      const cleaned = sanitizePastedHtml(html)
      if (cleaned.trim()) {
        document.execCommand('insertHTML', false, cleaned)
      } else if (text) {
        document.execCommand('insertText', false, text)
      }
    } else if (text) {
      document.execCommand('insertText', false, text)
    }
    emitFromEditor()
    updateActive()
  }

  const buttonTitle = (label: string, shortcut?: string) =>
    shortcut ? `${label} (${shortcut})` : label

  return (
    <div className={`rte${fullscreen ? ' rte-fullscreen' : ''}`}>
      <div className="rte-toolbar" role="toolbar" aria-label="লেখা সম্পাদনার টুলবার">
        <select
          className="rte-select"
          value={active.block}
          title="অনুচ্ছেদের ধরন"
          aria-label="অনুচ্ছেদের ধরন"
          disabled={sourceMode}
          onFocus={saveSelection}
          onChange={(event) => setBlock(event.target.value)}
        >
          <option value="p">সাধারণ অনুচ্ছেদ</option>
          <option value="h2">শিরোনাম (বড়)</option>
          <option value="h3">উপ-শিরোনাম</option>
          <option value="blockquote">উক্তি / কোট</option>
        </select>

        <div className="rte-group">
          <ToolButton
            title={buttonTitle('বোল্ড', 'Ctrl+B')}
            active={active.bold}
            disabled={sourceMode}
            onClick={() => exec('bold')}
          >
            <Bold size={16} />
          </ToolButton>
          <ToolButton
            title={buttonTitle('ইটালিক', 'Ctrl+I')}
            active={active.italic}
            disabled={sourceMode}
            onClick={() => exec('italic')}
          >
            <Italic size={16} />
          </ToolButton>
          <ToolButton
            title={buttonTitle('আন্ডারলাইন', 'Ctrl+U')}
            active={active.underline}
            disabled={sourceMode}
            onClick={() => exec('underline')}
          >
            <Underline size={16} />
          </ToolButton>
          <ToolButton
            title="স্ট্রাইকথ্রু"
            active={active.strike}
            disabled={sourceMode}
            onClick={() => exec('strikeThrough')}
          >
            <Strikethrough size={16} />
          </ToolButton>
        </div>

        <div className="rte-group" title="নির্বাচিত লেখার ফন্ট সাইজ">
          <ToolButton title="ফন্ট ছোট করুন" disabled={sourceMode} onClick={() => changeFontSize(-2)}>
            <Minus size={15} />
          </ToolButton>
          <span className="rte-label">ফন্ট</span>
          <ToolButton title="ফন্ট বড় করুন" disabled={sourceMode} onClick={() => changeFontSize(2)}>
            <Plus size={15} />
          </ToolButton>
        </div>

        <div className="rte-group">
          <ToolButton
            title="বুলেট তালিকা"
            active={active.ul}
            disabled={sourceMode}
            onClick={() => exec('insertUnorderedList')}
          >
            <List size={16} />
          </ToolButton>
          <ToolButton
            title="নম্বরযুক্ত তালিকা"
            active={active.ol}
            disabled={sourceMode}
            onClick={() => exec('insertOrderedList')}
          >
            <ListOrdered size={16} />
          </ToolButton>
          <ToolButton
            title="উক্তি / কোট ব্লক"
            active={active.block === 'blockquote'}
            disabled={sourceMode}
            onClick={() => setBlock(active.block === 'blockquote' ? 'p' : 'blockquote')}
          >
            <Quote size={16} />
          </ToolButton>
        </div>

        <div className="rte-group">
          <ToolButton
            title="বাম দিকে"
            active={active.align === 'left'}
            disabled={sourceMode}
            onClick={() => exec('justifyLeft')}
          >
            <AlignLeft size={16} />
          </ToolButton>
          <ToolButton
            title="মাঝখানে"
            active={active.align === 'center'}
            disabled={sourceMode}
            onClick={() => exec('justifyCenter')}
          >
            <AlignCenter size={16} />
          </ToolButton>
          <ToolButton
            title="ডান দিকে"
            active={active.align === 'right'}
            disabled={sourceMode}
            onClick={() => exec('justifyRight')}
          >
            <AlignRight size={16} />
          </ToolButton>
          <ToolButton
            title="সমান দুই পাশে"
            active={active.align === 'justify'}
            disabled={sourceMode}
            onClick={() => exec('justifyFull')}
          >
            <AlignJustify size={16} />
          </ToolButton>
        </div>

        <div className="rte-group">
          <ToolButton title="লিংক যোগ করুন" disabled={sourceMode} onClick={openLinkDialog}>
            <LinkIcon size={16} />
          </ToolButton>
          <ToolButton title="লিংক সরান" disabled={sourceMode} onClick={() => exec('unlink')}>
            <Unlink size={16} />
          </ToolButton>
          <ToolButton
            title={uploading ? 'ছবি আপলোড হচ্ছে…' : 'লেখার ভিতরে ছবি যোগ করুন'}
            disabled={sourceMode || uploading}
            onClick={pickImage}
          >
            {uploading ? <Loader2 size={16} className="rte-spin" /> : <ImagePlus size={16} />}
          </ToolButton>
        </div>

        <div className="rte-group">
          <ToolButton title="ফরম্যাটিং মুছুন" disabled={sourceMode} onClick={() => exec('removeFormat')}>
            <RemoveFormatting size={16} />
          </ToolButton>
          <ToolButton title="পূর্বাবস্থা (Undo)" disabled={sourceMode} onClick={() => exec('undo')}>
            <Undo2 size={15} />
          </ToolButton>
          <ToolButton title="পুনরায় (Redo)" disabled={sourceMode} onClick={() => exec('redo')}>
            <Redo2 size={15} />
          </ToolButton>
        </div>

        <span className="rte-spacer" />

        <div className="rte-group">
          <ToolButton
            title={fullscreen ? 'স্বাভাবিক মাপে ফিরুন (Esc)' : 'বড় মাপে লিখুন'}
            active={fullscreen}
            onClick={() => setFullscreen((prev) => !prev)}
          >
            {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </ToolButton>
          <ToolButton
            title={sourceMode ? 'ভিজ্যুয়াল এডিটরে ফিরুন' : 'HTML কোড দেখুন / সম্পাদনা করুন'}
            active={sourceMode}
            onClick={() => {
              if (sourceMode) {
                setSourceMode(false)
                setError('')
                // Force the visual editor to pick up the edited source HTML.
                lastHtmlRef.current = '\u0000'
              } else {
                setSourceHtml(value || '')
                lastHtmlRef.current = value || ''
                setSourceMode(true)
              }
            }}
          >
            <Code size={16} />
            <span className="rte-btn-text">HTML</span>
          </ToolButton>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="rte-file"
        style={{ display: 'none' }}
        onChange={async (event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          for (const file of files) {
            await handleImageFile(file)
          }
        }}
      />

      {sourceMode ? (
        <textarea
          className="rte-source mono"
          rows={18}
          value={sourceHtml}
          aria-label="HTML কোড"
          spellCheck={false}
          onChange={(event) => {
            const next = event.target.value
            setSourceHtml(next)
            lastHtmlRef.current = next
            onChange(next)
          }}
        />
      ) : (
        <div
          ref={editorRef}
          className="rte-editor storyDetailFont"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="খবরের পূর্ণ লেখা"
          data-placeholder={placeholder || 'এখানে খবরের পূর্ণ লেখা লিখুন…'}
          onInput={emitFromEditor}
          onKeyDown={handleKeyDown}
          onKeyUp={updateActive}
          onMouseUp={updateActive}
          onBlur={saveSelection}
          onPaste={handlePaste}
        />
      )}

      {uploading && (
        <div className="rte-status">
          <Loader2 size={14} className="rte-spin" />
          <span>ছবি আপলোড হচ্ছে… {uploadPct}%</span>
          <span className="rte-progress" aria-hidden="true">
            <span style={{ width: `${uploadPct ?? 0}%` }} />
          </span>
        </div>
      )}
      {error && <div className="rte-error">{error}</div>}
      <div className="rte-footer">
        <span className="rte-hint">
          <strong>Ctrl+B</strong> বোল্ড · <strong>Ctrl+I</strong> ইটালিক · <strong>Ctrl+U</strong> আন্ডারলাইন — ছবি টুলবার থেকে আপলোড হবে, সরাসরি URL বসাতে হবে না।
        </span>
        <span className="rte-count">{wordCount} শব্দ</span>
      </div>

      {linkDialog.open && (
        <div
          className="rte-dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="লিংক যোগ করুন"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLinkDialog(CLOSED_LINK_DIALOG)
          }}
        >
          <form className="rte-dialog" onSubmit={submitLink}>
            <div className="rte-dialog-head">
              <h3>লিংক যোগ করুন</h3>
              <button
                type="button"
                className="rte-dialog-close"
                aria-label="বন্ধ করুন"
                onClick={() => setLinkDialog(CLOSED_LINK_DIALOG)}
              >
                <X size={17} />
              </button>
            </div>
            <FloatingField label="লিংক URL">
              <input
                type="text"
                value={linkDialog.href}
                autoFocus
                onChange={(event) => setLinkDialog((prev) => ({ ...prev, href: event.target.value }))}
                placeholder=" "
              />
            </FloatingField>
            <FloatingField label="লেখা (ঐচ্ছিক — খালি থাকলে URL দেখাবে)">
              <input
                type="text"
                value={linkDialog.text}
                onChange={(event) => setLinkDialog((prev) => ({ ...prev, text: event.target.value }))}
                placeholder=" "
              />
            </FloatingField>
            <div className="rte-dialog-actions">
              <button
                type="button"
                className="rte-dialog-btn"
                onClick={() => setLinkDialog(CLOSED_LINK_DIALOG)}
              >
                বাতিল
              </button>
              <button type="submit" className="rte-dialog-btn rte-dialog-primary">
                লিংক যোগ করুন
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
