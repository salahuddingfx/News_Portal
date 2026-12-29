import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Mail, Send, Trash2 } from 'lucide-react'
import {
  deleteNewsletterSubscriber,
  listNewsletterSubscribers,
  listPosts,
  sendNewsletterUpdate,
  type NewsletterStatus,
  type NewsletterSubscriber,
  type PostItem,
} from '../api'
import Checkbox from '../components/Checkbox'
import FloatingField from '../components/FloatingField'
import { useLiveEvents } from '../live'

const STATUS_LABEL: Record<NewsletterStatus, string> = {
  active: 'সক্রিয়',
  unsubscribed: 'আনসাবস্ক্রাইবড',
}

const STATUS_BADGE: Record<NewsletterStatus, string> = {
  active: 'badge badge-publish',
  unsubscribed: 'badge badge-trash',
}

function formatDate(value: string): string {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  const bn = '০১২৩৪৫৬৭৮৯'
  const digits = (s: string | number) => String(s).replace(/\d/g, (d) => bn[Number(d)])
  const months = ['জানু', 'ফেব', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']
  return `${digits(date.getDate())} ${months[date.getMonth()]} ${digits(date.getFullYear())}`
}

export default function NewsletterPage() {
  const [items, setItems] = useState<NewsletterSubscriber[]>([])
  const [counts, setCounts] = useState({ all: 0, active: 0, unsubscribed: 0 })
  const [filter, setFilter] = useState<'' | NewsletterStatus>('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [posts, setPosts] = useState<PostItem[]>([])
  const [selectedPostIds, setSelectedPostIds] = useState<number[]>([])
  const [subject, setSubject] = useState('')
  const [intro, setIntro] = useState('')
  const [sending, setSending] = useState(false)
  const [sendFlash, setSendFlash] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const loadSubscribers = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true)
      listNewsletterSubscribers(filter, search.trim())
        .then((data) => {
          setItems(data.items)
          setCounts(data.counts)
          setError('')
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'সাবস্ক্রাইবার লোড করা যায়নি।'))
        .finally(() => setLoading(false))
    },
    [filter, search]
  )

  useEffect(() => {
    loadSubscribers()
  }, [loadSubscribers])

  useEffect(() => {
    listPosts({ status: 'publish' })
      .then((data) => setPosts((data.items || []).slice(0, 12)))
      .catch(() => {})
  }, [])

  useLiveEvents(['newsletter.*'], () => loadSubscribers(true))

  function togglePost(id: number, checked: boolean) {
    setSelectedPostIds((prev) => {
      if (checked) return prev.includes(id) ? prev : [...prev, id]
      return prev.filter((item) => item !== id)
    })
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault()
    setSendFlash(null)
    if (counts.active === 0) {
      setSendFlash({ kind: 'err', text: 'কোনো সক্রিয় সাবস্ক্রাইবার নেই।' })
      return
    }
    setSending(true)
    try {
      const res = await sendNewsletterUpdate({
        subject: subject.trim(),
        intro: intro.trim(),
        postIds: selectedPostIds,
      })
      setSendFlash({
        kind: 'ok',
        text: `সফলভাবে ${res.sent} জন সাবস্ক্রাইবারকে নিউজলেটার পাঠানো হয়েছে${res.failed ? ` (${res.failed} টি ব্যর্থ)` : ''}।`,
      })
      setSubject('')
      setIntro('')
      setSelectedPostIds([])
    } catch (err) {
      setSendFlash({
        kind: 'err',
        text: err instanceof Error ? err.message : 'নিউজলেটার পাঠানো যায়নি।',
      })
    } finally {
      setSending(false)
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('এই সাবস্ক্রাইবারকে তালিকা থেকে মুছে ফেলবেন?')) return
    try {
      await deleteNewsletterSubscriber(id)
      loadSubscribers(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।')
    }
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <h1>নিউজলেটার</h1>
          <p className="muted">
            সক্রিয়: {counts.active} · আনসাবস্ক্রাইবড: {counts.unsubscribed} · মোট: {counts.all}
          </p>
        </div>
      </div>

      {/* Send newsletter update */}
      <form className="card" onSubmit={handleSend} style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mail size={18} />
          <h2 style={{ margin: 0, fontSize: 17 }}>সংবাদ আপডেট পাঠান</h2>
        </div>

        {sendFlash && (
          <div className={`flash ${sendFlash.kind === 'ok' ? 'flash-success' : 'flash-error'}`}>
            {sendFlash.text}
          </div>
        )}

        <FloatingField label="ইমেইলের শিরোনাম *">
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder=" "
          />
        </FloatingField>

        <FloatingField label="সংক্ষিপ্ত ভূমিকা / বার্তা">
          <textarea
            rows={3}
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            placeholder=" "
          />
        </FloatingField>

        {posts.length > 0 && (
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
              খবর যুক্ত করুন (ঐচ্ছিক — নির্বাচিত {selectedPostIds.length} টি):
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: 8,
                maxHeight: 210,
                overflowY: 'auto',
                padding: 10,
                border: '1px solid var(--border)',
                borderRadius: 10,
              }}
            >
              {posts.map((post) => (
                <Checkbox
                  key={post.id}
                  checked={selectedPostIds.includes(post.id)}
                  onChange={(checked) => togglePost(post.id, checked)}
                >
                  <span style={{ fontSize: 13, lineHeight: 1.4 }}>{post.title}</span>
                </Checkbox>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={sending || counts.active === 0}>
            <Send size={15} />
            <span>{sending ? 'পাঠানো হচ্ছে…' : `${counts.active} জন সক্রিয় সাবস্ক্রাইবারকে পাঠান`}</span>
          </button>
        </div>
      </form>

      {/* Subscribers list */}
      <div className="card" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['', 'active', 'unsubscribed'] as const).map((st) => (
              <button
                key={st || 'all'}
                type="button"
                className={`btn ${filter === st ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilter(st)}
              >
                {st === '' ? `সব (${counts.all})` : `${STATUS_LABEL[st]} (${counts[st]})`}
              </button>
            ))}
          </div>

          <div style={{ minWidth: 220 }}>
            <FloatingField label="ইমেইল বা নাম খুঁজুন">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder=" "
              />
            </FloatingField>
          </div>
        </div>

        {error && <div className="flash flash-error">{error}</div>}

        {loading ? (
          <div className="loading">লোড হচ্ছে…</div>
        ) : items.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>কোনো সাবস্ক্রাইবার পাওয়া যায়নি।</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ইমেইল</th>
                  <th>নাম</th>
                  <th>অবস্থা</th>
                  <th>তারিখ</th>
                  <th style={{ width: 70 }}>মুছুন</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td data-label="ইমেইল">{item.email}</td>
                    <td data-label="নাম">{item.name || '—'}</td>
                    <td data-label="অবস্থা">
                      <span className={STATUS_BADGE[item.status]}>{STATUS_LABEL[item.status]}</span>
                    </td>
                    <td data-label="তারিখ">{formatDate(item.createdAt)}</td>
                    <td data-label="মুছুন">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        aria-label="সাবস্ক্রাইবার মুছুন"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
