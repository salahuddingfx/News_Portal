import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createPost,
  getPost,
  listCategories,
  publicImageUrl,
  updatePost,
  type CategoryItem,
  type PostDetail,
  type PostInput,
  type PostStatus,
} from '../api'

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

/** "2026-11-22 17:41:21" → "2026-11-22T17:41" for <input type="datetime-local">. */
function toLocalInput(value: string | null): string {
  if (!value) return ''
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(value)
  return match ? `${match[1]}T${match[2]}` : ''
}

export default function PostFormPage() {
  const { id } = useParams()
  const postId = id ? Number(id) : null
  const navigate = useNavigate()

  const [form, setForm] = useState<PostInput>(EMPTY)
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [post, setPost] = useState<PostDetail | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(postId))

  useEffect(() => {
    listCategories()
      .then((data) => setCategories(data.items))
      .catch((err) => setError(err.message))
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
          image_url: /^https?:\/\//i.test(data.image) ? data.image : '',
        })
        setImagePreview(data.image)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [postId])

  function set<K extends keyof PostInput>(key: K, value: PostInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleFile(file: File | undefined) {
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (postId) {
        await updatePost(postId, form, imageFile)
      } else {
        await createPost(form, imageFile)
      }
      navigate('/posts')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="loading">লোড হচ্ছে…</div>

  return (
    <>
      <header className="page-head">
        <h1>{postId ? 'খবর সম্পাদনা' : 'নতুন খবর'}</h1>
        <Link className="btn btn-ghost" to="/posts">
          ← তালিকা
        </Link>
      </header>

      {error && <div className="flash flash-error">{error}</div>}

      <form className="panel form-grid" onSubmit={handleSubmit}>
        <label className="span-2">
          শিরোনাম *
          <input
            type="text"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            required
          />
        </label>

        <label>
          ক্যাটাগরি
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
        </label>

        <label>
          অবস্থা
          <select value={form.status} onChange={(e) => set('status', e.target.value as PostStatus)}>
            <option value="publish">প্রকাশিত</option>
            <option value="draft">খসড়া</option>
            <option value="trash">ট্র্যাশ</option>
          </select>
        </label>

        <label className="span-2">
          সংক্ষিপ্ত বিবরণ (এক্সার্পট)
          <textarea
            rows={2}
            value={form.excerpt}
            onChange={(e) => set('excerpt', e.target.value)}
          />
        </label>

        <label className="span-2">
          খবরের পূর্ণ লেখা * <span className="muted small">— HTML চলবে (p, img, strong, a ইত্যাদি)</span>
          <textarea
            className="mono"
            rows={16}
            value={form.content}
            onChange={(e) => set('content', e.target.value)}
            required
          />
        </label>

        <label>
          ছবি আপলোড
          <input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
        <label>
          অথবা ছবির URL <span className="muted small">(আপলোড না থাকলে)</span>
          <input
            type="url"
            value={form.image_url}
            onChange={(e) => set('image_url', e.target.value)}
            placeholder="https://…"
          />
        </label>

        {(imagePreview || post?.image) && (
          <div className="span-2 thumb-preview">
            <img
              src={imageFile ? imagePreview : publicImageUrl(imagePreview || post?.image || '')}
              alt=""
            />
            <span className="muted small">{imageFile ? imageFile.name : imagePreview || post?.image}</span>
          </div>
        )}

        <label className="span-2">
          ছবির alt টেক্সট
          <input type="text" value={form.image_alt} onChange={(e) => set('image_alt', e.target.value)} />
        </label>

        <label>
          লেখক
          <input
            type="text"
            value={form.author}
            onChange={(e) => set('author', e.target.value)}
            placeholder="ফোকাস প্রতিবেদক"
          />
        </label>

        <label>
          প্রকাশের সময়
          <input
            type="datetime-local"
            value={form.published_at}
            onChange={(e) => set('published_at', e.target.value)}
          />
        </label>

        <label className="span-2">
          ট্যাগ <span className="muted small">— কমা দিয়ে আলাদা করুন</span>
          <input
            type="text"
            value={form.tags}
            onChange={(e) => set('tags', e.target.value)}
            placeholder="কক্সবাজার, পর্যটন"
          />
        </label>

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
