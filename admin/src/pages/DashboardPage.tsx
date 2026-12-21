import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStats, type DashboardStats } from '../api'
import { useAuth } from '../auth'

const STATUS_LABEL: Record<string, string> = {
  publish: 'প্রকাশিত',
  draft: 'খসড়া',
  trash: 'ট্র্যাশ',
}

export default function DashboardPage() {
  const { can } = useAuth()
  const [data, setData] = useState<DashboardStats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getStats().then(setData).catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="flash flash-error">{error}</div>
  if (!data) return <div className="loading">লোড হচ্ছে…</div>

  const { stats, recent } = data

  return (
    <>
      <header className="page-head">
        <h1>ড্যাশবোর্ড</h1>
        {can('posts.create') && (
          <Link className="btn btn-primary" to="/posts/new">
            + নতুন খবর
          </Link>
        )}
      </header>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-num">{stats.published}</span>
          <span className="stat-label">প্রকাশিত খবর</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.draft}</span>
          <span className="stat-label">খসড়া</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.trash}</span>
          <span className="stat-label">ট্র্যাশ</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.categories}</span>
          <span className="stat-label">ক্যাটাগরি</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.users}</span>
          <span className="stat-label">ব্যবহারকারী</span>
        </div>
      </div>

      <section className="panel">
        <h2>সাম্প্রতিক আপডেট</h2>
        <table className="table">
          <thead>
            <tr>
              <th>শিরোনাম</th>
              <th>অবস্থা</th>
              <th>আপডেট</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 && (
              <tr>
                <td colSpan={4} className="empty">
                  এখনো কোনো খবর নেই — <Link to="/posts/new">প্রথম খবরটি যোগ করুন</Link>।
                </td>
              </tr>
            )}
            {recent.map((row) => (
              <tr key={row.id}>
                <td className="cell-title">{row.title}</td>
                <td>
                  <span className={`badge badge-${row.status}`}>{STATUS_LABEL[row.status]}</span>
                </td>
                <td className="muted">{row.updatedAt}</td>
                <td className="cell-actions">
                  {can('posts.edit') && <Link to={`/posts/${row.id}/edit`}>সম্পাদনা</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
