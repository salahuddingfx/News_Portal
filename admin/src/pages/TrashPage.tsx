import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import { deletePost, listPosts, publicImageUrl, restorePost, type PostItem } from '../api'
import FloatingField from '../components/FloatingField'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

export default function TrashPage() {
  const toast = useToast()
  const [items, setItems] = useState<PostItem[]>([])
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true)
      listPosts({ status: 'trash', q: search })
        .then((data) => {
          setItems(data.items)
          setError('')
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'ট্র্যাশ লোড করা যায়নি।'))
        .finally(() => setLoading(false))
    },
    [search]
  )

  useEffect(load, [load])

  useLiveEvents(['post.*'], () => load(true))

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    setSearch(query.trim())
  }

  async function handleRestore(post: PostItem) {
    setBusyId(post.id)
    try {
      await restorePost(post.id)
      toast.success('খবরটি খসড়া হিসেবে পুনরুদ্ধার হয়েছে।')
      load(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'পুনরুদ্ধার ব্যর্থ হয়েছে।'
      setError(message)
      toast.error(message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(post: PostItem) {
    if (!window.confirm('খবরটি স্থায়ীভাবে মুছে ফেলবেন? এটি ফেরানো যাবে না।')) return
    setBusyId(post.id)
    try {
      await deletePost(post.id, true)
      toast.success('খবরটি স্থায়ীভাবে মুছে ফেলা হয়েছে।')
      load(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ডিলিট ব্যর্থ হয়েছে।'
      setError(message)
      toast.error(message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>ট্র্যাশ</h1>
          <p className="muted small" style={{ margin: 0 }}>
            ট্র্যাশে পাঠানো খবরগুলো এখানে থাকে। পুনরুদ্ধার করলে খবরটি খসড়া হিসেবে ফিরে আসবে।
          </p>
        </div>
      </header>

      <form className="filters" onSubmit={handleFilter}>
        <FloatingField label="ট্র্যাশে থাকা খবর খুঁজুন…">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder=" "
          />
        </FloatingField>
        <button className="btn" type="submit">
          ছাঁকুনি
        </button>
        {search && (
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              setQuery('')
              setSearch('')
            }}
          >
            মুছুন
          </button>
        )}
      </form>

      {error && <div className="flash flash-error">{error}</div>}

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>শিরোনাম</th>
                <th>ক্যাটাগরি</th>
                <th>প্রকাশকাল</th>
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
                    ট্র্যাশে কোনো খবর নেই।
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((post) => (
                  <tr key={post.id}>
                    <td className="cell-title" data-label="শিরোনাম">
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {post.image ? (
                          <img
                            className="thumb"
                            src={publicImageUrl(post.image)}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <span className="thumb" />
                        )}
                        <span>
                          {post.title}
                          <span className="muted small"> · ID {post.wpId}</span>
                        </span>
                      </div>
                    </td>
                    <td data-label="ক্যাটাগরি">{post.categoryName || '—'}</td>
                    <td className="muted" data-label="প্রকাশকাল">
                      {post.publishedAt || '—'}
                    </td>
                    <td className="cell-actions">
                      <button
                        type="button"
                        className="link-btn"
                        disabled={busyId === post.id}
                        onClick={() => handleRestore(post)}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        পুনরুদ্ধার
                      </button>
                      <button
                        type="button"
                        className="link-btn danger"
                        disabled={busyId === post.id}
                        onClick={() => handleDelete(post)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        স্থায়ী মুছুন
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
