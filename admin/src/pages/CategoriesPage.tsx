import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { FolderPlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type CategoryItem,
} from '../api'
import FloatingField from '../components/FloatingField'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

interface Draft {
  name: string
  meta_title: string
  meta_description: string
}

const EMPTY_DRAFT: Draft = { name: '', meta_title: '', meta_description: '' }

export default function CategoriesPage() {
  const toast = useToast()
  const [items, setItems] = useState<CategoryItem[]>([])
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState<Draft>(EMPTY_DRAFT)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true)
    listCategories()
      .then((data) => {
        setItems(data.items)
        setError('')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  useLiveEvents(['category.*'], () => load(true))

  // Close the edit modal on Escape and lock page scroll while it is open.
  useEffect(() => {
    if (editingId === null) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setEditingId(null)
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKey)
    }
  }, [editingId])

  function fail(err: unknown) {
    const message = err instanceof Error ? err.message : 'কাজটি সম্পন্ন হয়নি।'
    setError(message)
    toast.error(message)
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setError('')
    setFlash('')
    try {
      await createCategory(draft)
      setDraft(EMPTY_DRAFT)
      setFlash('ক্যাটাগরি যোগ হয়েছে।')
      toast.success('ক্যাটাগরি যোগ হয়েছে।')
      load()
    } catch (err) {
      fail(err)
    }
  }

  function startEdit(cat: CategoryItem) {
    setError('')
    setFlash('')
    setEditingId(cat.id)
    setEditDraft({
      name: cat.name,
      meta_title: cat.metaTitle,
      meta_description: cat.metaDescription,
    })
  }

  function closeEdit() {
    setEditingId(null)
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault()
    if (editingId === null) return
    setError('')
    setFlash('')
    try {
      await updateCategory(editingId, editDraft)
      setEditingId(null)
      setFlash('ক্যাটাগরি আপডেট হয়েছে।')
      toast.success('ক্যাটাগরি আপডেট হয়েছে।')
      load()
    } catch (err) {
      fail(err)
    }
  }

  async function handleDelete(cat: CategoryItem) {
    if (!window.confirm(`“${cat.name}” মুছে ফেলবেন? খবরগুলো থাকবে, শুধু ক্যাটাগরি সংযোগ সরবে।`)) {
      return
    }
    setError('')
    setFlash('')
    try {
      await deleteCategory(cat.id)
      setFlash('ক্যাটাগরি মুছে ফেলা হয়েছে।')
      toast.success('ক্যাটাগরি মুছে ফেলা হয়েছে।')
      load()
    } catch (err) {
      fail(err)
    }
  }

  const editingCat = items.find((cat) => cat.id === editingId) || null

  return (
    <>
      <header className="page-head">
        <h1>ক্যাটাগরি</h1>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <div className="two-col cat-cols">
        <section className="panel cat-list-panel">
          <h2>তালিকা</h2>
          <div className="cat-list">
            {loading && <div className="cat-empty">লোড হচ্ছে…</div>}
            {!loading && items.length === 0 && <div className="cat-empty">কোনো ক্যাটাগরি নেই।</div>}
            {!loading &&
              items.map((cat) => (
                <div key={cat.id} className="cat-row">
                  <div className="cat-row-main">
                    <div className="cat-row-name">{cat.name}</div>
                    <div className="cat-row-meta">
                      <span className="mono">{cat.slug}</span>
                      <span className="cat-row-sep" aria-hidden="true">
                        ·
                      </span>
                      <span>{cat.postCount} খবর</span>
                    </div>
                  </div>
                  <div className="cat-row-actions">
                    <button
                      type="button"
                      className="cat-act"
                      aria-label={`${cat.name} সম্পাদনা করুন`}
                      title="সম্পাদনা"
                      onClick={() => startEdit(cat)}
                    >
                      <Pencil size={15} />
                      <span>সম্পাদনা</span>
                    </button>
                    <button
                      type="button"
                      className="cat-act danger"
                      aria-label={`${cat.name} মুছুন`}
                      title="মুছুন"
                      onClick={() => handleDelete(cat)}
                    >
                      <Trash2 size={15} />
                      <span>মুছুন</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </section>

        <section className="panel cat-new-panel">
          <div className="cat-new-head">
            <span className="cat-new-ic" aria-hidden="true">
              <FolderPlus size={19} />
            </span>
            <div className="cat-new-headtext">
              <h2>নতুন ক্যাটাগরি</h2>
              <p>নতুন ক্যাটাগরি যোগ করে খবরগুলো সাজান।</p>
            </div>
          </div>
          <form className="stack cat-new-form" onSubmit={handleCreate}>
            <FloatingField label="নাম *">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                required
                placeholder=" "
              />
            </FloatingField>
            <FloatingField label="মেটা টাইটেল">
              <input
                type="text"
                value={draft.meta_title}
                placeholder=" "
                onChange={(e) => setDraft({ ...draft, meta_title: e.target.value })}
              />
            </FloatingField>
            <FloatingField label="মেটা বর্ণনা">
              <textarea
                rows={3}
                value={draft.meta_description}
                placeholder=" "
                onChange={(e) => setDraft({ ...draft, meta_description: e.target.value })}
              />
            </FloatingField>
            <button className="btn btn-primary cat-new-submit" type="submit">
              <Plus size={16} />
              যোগ করুন
            </button>
          </form>
        </section>
      </div>

      {editingId !== null && (
        <div
          className="cat-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeEdit()
          }}
        >
          <div
            className="cat-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cat-modal-title"
          >
            <div className="cat-modal-head">
              <h2 id="cat-modal-title">ক্যাটাগরি সম্পাদনা</h2>
              <button
                type="button"
                className="cat-modal-close"
                aria-label="বন্ধ করুন"
                onClick={closeEdit}
              >
                <X size={18} />
              </button>
            </div>
            {editingCat && (
              <div className="cat-modal-sub">
                স্লাগ: <span className="mono">{editingCat.slug}</span>
              </div>
            )}
            <form className="stack" onSubmit={saveEdit}>
              <FloatingField label="নাম">
                <input
                  type="text"
                  value={editDraft.name}
                  placeholder=" "
                  onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                  required
                  autoFocus
                />
              </FloatingField>
              <FloatingField label="মেটা টাইটেল">
                <input
                  type="text"
                  placeholder=" "
                  value={editDraft.meta_title}
                  onChange={(e) => setEditDraft({ ...editDraft, meta_title: e.target.value })}
                />
              </FloatingField>
              <FloatingField label="মেটা বর্ণনা">
                <textarea
                  rows={3}
                  placeholder=" "
                  value={editDraft.meta_description}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, meta_description: e.target.value })
                  }
                />
              </FloatingField>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit">
                  সংরক্ষণ
                </button>
                <button className="btn btn-ghost" type="button" onClick={closeEdit}>
                  বাতিল
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
