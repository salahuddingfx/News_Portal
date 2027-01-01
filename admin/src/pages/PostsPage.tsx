import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { deletePost, listPosts, publicImageUrl, type PostItem } from '../api'
import FloatingField from '../components/FloatingField'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

const STATUS_LABEL: Record<string, string> = {
  publish: 'প্রকাশিত',
  draft: 'খসড়া',
  trash: 'ট্র্যাশ',
}

export default function PostsPage() {
  const toast = useToast()
  const [items, setItems] = useState<PostItem[]>([])
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true)
    listPosts({ status, q: search })
      .then((data) => {
        setItems(data.items)
        setError('')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [status, search])

  useEffect(load, [load])

  // Any post change (this tab, another admin, another device) refreshes the list.
  useLiveEvents(['post.*'], () => load(true))

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    setSearch(query.trim())
  }

  async function handleDelete(post: PostItem) {
    const permanent = post.status === 'trash'
    const message = permanent
      ? 'খবরটি স্থায়ীভাবে মুছে ফেলবেন?'
      : 'খবরটি ট্র্যাশে পাঠাবেন?'
    if (!window.confirm(message)) return
    try {
      await deletePost(post.id, permanent)
      toast.success(permanent ? 'খবরটি স্থায়ীভাবে মুছে ফেলা হয়েছে।' : 'খবরটি ট্র্যাশে পাঠানো হয়েছে।')
      load()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ডিলিট ব্যর্থ হয়েছে।'
      setError(message)
      toast.error(message)
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>খবর</h1>
        <Link className="btn btn-primary" to="/posts/new">
          + নতুন খবর
        </Link>
      </header>

      <form className="filters" onSubmit={handleFilter}>
        <FloatingField label="শিরোনাম, ট্যাগ বা লেখক খুঁজুন…">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder=" "
          />
        </FloatingField>
        <FloatingField label="অবস্থা">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">সব অবস্থা</option>
            <option value="publish">প্রকাশিত</option>
            <option value="draft">খসড়া</option>
            <option value="trash">ট্র্যাশ</option>
          </select>
        </FloatingField>
        <button className="btn" type="submit">
          ছাঁকুনি
        </button>
        {(search || status) && (
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              setQuery('')
              setSearch('')
              setStatus('')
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
                <th>অবস্থা</th>
                <th>প্রকাশকাল</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="empty">
                    লোড হচ্ছে…
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">
                    কোনো খবর পাওয়া যায়নি।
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
                    <td data-label="অবস্থা">
                      <span className={`badge badge-${post.status}`}>{STATUS_LABEL[post.status]}</span>
                    </td>
                    <td className="muted" data-label="প্রকাশকাল">{post.publishedAt || '—'}</td>
                    <td className="cell-actions">
                      <Link to={`/posts/${post.id}/edit`}>সম্পাদনা</Link>
                      <button
                        type="button"
                        className="link-btn danger"
                        onClick={() => handleDelete(post)}
                      >
                        {post.status === 'trash' ? 'স্থায়ী মুছুন' : 'ট্র্যাশ'}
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
