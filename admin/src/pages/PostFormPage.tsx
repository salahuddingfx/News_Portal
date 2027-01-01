import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Minus, Plus } from 'lucide-react'
import {
  createPost,
  getPost,
  getSettings,
  listCategories,
  updatePost,
  type CategoryItem,
  type PostDetail,
  type PostInput,
  type PostStatus,
} from '../api'

interface TeamAuthorOption {
  name: string
  role: string
}
import { FileUploader } from '../components/FileUploader'
import FloatingField from '../components/FloatingField'
import PageSkeleton from '../components/PageSkeleton'
import { DateTimePicker } from '../components/DateTimePicker'
import RichTextEditor from '../components/RichTextEditor'
import { useToast } from '../toast'

const EMPTY: PostInput = {
  title: '',
  excerpt: '',
  content: '',
  category_id: '',
  tags: '',
  author: '',
  status: 'publish',
  published_at: '',
  image_alt: '',
  image_url: '',
}

/** "2026-11-22 17:41:21" → "2026-11-22T17:41" for the date/time picker. */
function toLocalInput(value: string | null): string {
  if (!value) return ''
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(value)
  return match ? `${match[1]}T${match[2]}` : ''
}

export default function PostFormPage() {
  const { id } = useParams()
  const postId = id ? Number(id) : null
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState<PostInput>(EMPTY)
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [authors, setAuthors] = useState<TeamAuthorOption[]>([])
  const [customAuthor, setCustomAuthor] = useState(false)
  const [post, setPost] = useState<PostDetail | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(postId))
  const [showImageUrl, setShowImageUrl] = useState(false)

  useEffect(() => {
    listCategories()
      .then((data) => setCategories(data.items))
      .catch((err) => setError(err.message))

    getSettings()
      .then((settings) => {
        const team = settings.team as { groups?: Array<{ members?: Array<{ name?: string; role?: string }> }> } | undefined
        const list: TeamAuthorOption[] = []
        const seen = new Set<string>()
        for (const group of team?.groups ?? []) {
          for (const m of group.members ?? []) {
            const name = (m.name || '').trim()
            if (!name || seen.has(name)) continue
            seen.add(name)
            list.push({ name, role: (m.role || '').trim() })
          }
        }
        setAuthors(list)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!postId) return
    getPost(postId)
      .then((data) => {
        setPost(data)
        setForm({
          title: data.title,
          excerpt: data.excerpt,
          content: data.content,
          category_id: data.categoryId ?? '',
          tags: data.tags,
          author: data.author,
          status: data.status,
          published_at: toLocalInput(data.publishedAt),
          image_alt: data.imageAlt,
          image_url: data.image || '',
        })
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [postId])

  function set<K extends keyof PostInput>(key: K, value: PostInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const plain = form.content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .trim()
    if (!plain) {
      setError('খবরের পূর্ণ লেখা লিখুন।')
      toast.error('খবরের পূর্ণ লেখা লিখুন।')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (postId) {
        await updatePost(postId, form)
        toast.success('খবরটি আপডেট হয়েছে।')
      } else {
        await createPost(form)
        toast.success('নতুন খবর সংরক্ষণ হয়েছে।')
      }
      navigate('/posts')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।'
      setError(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageSkeleton />

  // আপলোড করা নতুন ছবি না থাকলে বিদ্যমান ছবি দেখানো হয়
  const currentImage = form.image_url || (post?.image ?? '')

  return (
    <>
      <header className="page-head">
        <h1>{postId ? 'খবর সম্পাদনা' : 'নতুন খবর'}</h1>
        <Link className="btn btn-ghost" to="/posts">
          <ArrowLeft size={15} aria-hidden="true" />
          তালিকা
        </Link>
      </header>

      {error && <div className="flash flash-error">{error}</div>}

      <form className="panel form-grid" onSubmit={handleSubmit}>
        <FloatingField label="শিরোনাম *" className="span-2">
          <input
            type="text"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder=" "
            required
          />
        </FloatingField>

        <FloatingField label="ক্যাটাগরি">
          <select
            value={form.category_id}
            onChange={(e) => set('category_id', e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">— নির্বাচন করুন —</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </FloatingField>

        <FloatingField label="অবস্থা">
          <select value={form.status} onChange={(e) => set('status', e.target.value as PostStatus)}>
            <option value="publish">প্রকাশিত</option>
            <option value="draft">খসড়া</option>
            <option value="trash">ট্র্যাশ</option>
          </select>
        </FloatingField>

        <FloatingField label="সংক্ষিপ্ত বিবরণ (এক্সার্পট)" className="span-2">
          <textarea
            rows={2}
            value={form.excerpt}
            placeholder=" "
            onChange={(e) => set('excerpt', e.target.value)}
          />
        </FloatingField>

        <div className="span-2 rich-field">
          <span className="rich-field-label">
            খবরের পূর্ণ লেখা * <span className="muted small">— রিচ টেক্সট এডিটর</span>
          </span>
          <RichTextEditor
            key={postId ?? 'new'}
            value={form.content}
            onChange={(content) => set('content', content)}
            placeholder="খবরের পূর্ণ লেখা এখানে লিখুন…"
          />
        </div>

        <div className="span-2 featured-image-box">
          <FileUploader
            label="প্রধান ছবি (ফিচার্ড ইমেজ)"
            value={currentImage}
            onChange={(url) => set('image_url', url)}
            hint="ছবি সরাসরি আপলোড হবে; পুরনো ছবি থাকলে নতুন ছবি বাছলে সেটিই বদলাবে।"
          />
          <button
            type="button"
            className="image-url-toggle"
            onClick={() => setShowImageUrl((prev) => !prev)}
          >
            {showImageUrl ? (
              <>
                <Minus size={14} aria-hidden="true" />
                URL বাক্স লুকান
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                URL দিয়ে ছবি দিন
              </>
            )}
          </button>
          {showImageUrl && (
            <FloatingField label="ছবির সরাসরি URL" className="image-url-box">
              <input
                type="url"
                value={form.image_url}
                onChange={(e) => set('image_url', e.target.value)}
                placeholder=" "
              />
            </FloatingField>
          )}
        </div>

        <FloatingField label="ছবির alt টেক্সট" className="span-2">
          <input
            type="text"
            value={form.image_alt}
            onChange={(e) => set('image_alt', e.target.value)}
            placeholder=" "
          />
        </FloatingField>

        <div style={{ display: 'grid', gap: 10 }}>
          <FloatingField label="লেখক">
            <select
              value={customAuthor || (form.author && !authors.some((a) => a.name === form.author)) ? '__custom__' : form.author}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setCustomAuthor(true)
                } else {
                  setCustomAuthor(false)
                  set('author', e.target.value)
                }
              }}
            >
              <option value="">— টিম থেকে লেখক বাছুন —</option>
              {authors.map((a) => (
                <option key={a.name} value={a.name}>
                  {a.name}{a.role ? ` (${a.role})` : ''}
                </option>
              ))}
              <option value="__custom__">অন্যান্য / নিজে লিখুন…</option>
            </select>
          </FloatingField>
          {(customAuthor || (form.author && !authors.some((a) => a.name === form.author))) && (
            <FloatingField label="কাস্টম লেখকের নাম">
              <input
                type="text"
                value={form.author}
                onChange={(e) => set('author', e.target.value)}
                placeholder=" "
              />
            </FloatingField>
          )}
        </div>

        <div className="field">
          <span className="field-label">প্রকাশের সময়</span>
          <DateTimePicker value={form.published_at} onChange={(v) => set('published_at', v)} />
        </div>

        <FloatingField label="ট্যাগ" className="span-2">
          <input
            type="text"
            value={form.tags}
            onChange={(e) => set('tags', e.target.value)}
            placeholder=" "
          />
        </FloatingField>

        <div className="form-actions span-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'সংরক্ষণ হচ্ছে…' : postId ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
          </button>
          <Link className="btn btn-ghost" to="/posts">
            বাতিল
          </Link>
        </div>
      </form>
    </>
  )
}
