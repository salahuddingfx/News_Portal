import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type CategoryItem,
} from '../api'
import FloatingField from '../components/FloatingField'
import { useLiveEvents } from '../live'

interface Draft {
  name: string
  meta_title: string
  meta_description: string
}

const EMPTY_DRAFT: Draft = { name: '', meta_title: '', meta_description: '' }

export default function CategoriesPage() {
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

  function fail(err: unknown) {
    setError(err instanceof Error ? err.message : 'কাজটি সম্পন্ন হয়নি।')
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setError('')
    setFlash('')
    try {
      await createCategory(draft)
      setDraft(EMPTY_DRAFT)
      setFlash('ক্যাটাগরি যোগ হয়েছে।')
      load()
    } catch (err) {
      fail(err)
    }
  }

  function startEdit(cat: CategoryItem) {
    setEditingId(cat.id)
    setEditDraft({
      name: cat.name,
      meta_title: cat.metaTitle,
      meta_description: cat.metaDescription,
    })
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
      load()
    } catch (err) {
      fail(err)
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>ক্যাটাগরি</h1>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <div className="two-col">
        <section className="panel">
          <h2>তালিকা</h2>
          <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>নাম</th>
                <th>স্লাগ</th>
                <th>খবর</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={4} className="empty">
                    লোড হচ্ছে…
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty">
                    কোনো ক্যাটাগরি নেই।
                  </td>
                </tr>
              )}
              {items.map((cat) => (
                <tr key={cat.id}>
                  <td data-label="নাম">
                    {cat.name}
                    {editingId === cat.id && (
                      <form className="cat-edit" onSubmit={saveEdit}>
                        <FloatingField label="নাম">
                          <input
                            type="text"
                            value={editDraft.name}
                            placeholder=" "
                            onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                            required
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
                            rows={2}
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
                          <button
                            className="btn btn-ghost"
                            type="button"
                            onClick={() => setEditingId(null)}
                          >
                            বাতিল
                          </button>
                        </div>
                      </form>
                    )}
                  </td>
                  <td className="muted mono small" data-label="স্লাগ">{cat.slug}</td>
                  <td data-label="খবর">{cat.postCount}</td>
                  <td className="cell-actions">
                    <button type="button" className="link-btn" onClick={() => startEdit(cat)}>
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      className="link-btn danger"
                      onClick={() => handleDelete(cat)}
                    >
                      মুছুন
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>

        <section className="panel">
          <h2>নতুন ক্যাটাগরি</h2>
          <form className="stack" onSubmit={handleCreate}>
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
            <button className="btn btn-primary" type="submit">
              যোগ করুন
            </button>
          </form>
        </section>
      </div>
    </>
  )
}
