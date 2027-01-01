import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Mail, Send, Trash2, Users, UserX } from 'lucide-react'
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
import PageSkeleton from '../components/PageSkeleton'
import FloatingField from '../components/FloatingField'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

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
  const toast = useToast()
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
      toast.error('কোনো সক্রিয় সাবস্ক্রাইবার নেই।')
      return
    }
    setSending(true)
    try {
      const res = await sendNewsletterUpdate({
        subject: subject.trim(),
        intro: intro.trim(),
        postIds: selectedPostIds,
      })
      const sentText = `সফলভাবে ${res.sent} জন সাবস্ক্রাইবারকে নিউজলেটার পাঠানো হয়েছে${res.failed ? ` (${res.failed} টি ব্যর্থ)` : ''}।`
      setSendFlash({ kind: 'ok', text: sentText })
      toast.success(sentText)
      setSubject('')
      setIntro('')
      setSelectedPostIds([])
    } catch (err) {
      const text = err instanceof Error ? err.message : 'নিউজলেটার পাঠানো যায়নি।'
      setSendFlash({ kind: 'err', text })
      toast.error(text)
    } finally {
      setSending(false)
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('এই সাবস্ক্রাইবারকে তালিকা থেকে মুছে ফেলবেন?')) return
    try {
      await deleteNewsletterSubscriber(id)
      toast.success('সাবস্ক্রাইবার মুছে ফেলা হয়েছে।')
      loadSubscribers(true)
    } catch (err) {
      const text = err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।'
      setError(text)
      toast.error(text)
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>নিউজলেটার</h1>
          <p className="muted small" style={{ margin: 0 }}>
            সাবস্ক্রাইবারদের কাছে সরাসরি সংবাদ আপডেট পাঠান ও তালিকা পরিচালনা করুন।
          </p>
        </div>
      </header>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat stat-accent">
          <span className="stat-ic"><Users size={18} /></span>
          <span className="stat-num">{counts.all}</span>
          <span className="stat-label">মোট সাবস্ক্রাইবার</span>
        </div>
        <div className="stat">
          <span className="stat-ic"><CheckCircle2 size={18} /></span>
          <span className="stat-num">{counts.active}</span>
          <span className="stat-label">সক্রিয়</span>
        </div>
        <div className="stat">
          <span className="stat-ic"><UserX size={18} /></span>
          <span className="stat-num">{counts.unsubscribed}</span>
          <span className="stat-label">আনসাবস্ক্রাইবড</span>
        </div>
      </div>

      {/* Send newsletter update */}
      <form className="panel" onSubmit={handleSend} style={{ display: 'grid', gap: 14 }}>
        <div className="panel-head" style={{ marginBottom: 2 }}>
          <div>
            <h2>সংবাদ আপডেট পাঠান</h2>
            <p className="muted small" style={{ margin: 0 }}>
              সক্রিয় সব সাবস্ক্রাইবারের ইমেইলে একসাথে নিউজলেটার পৌঁছে যাবে।
            </p>
          </div>
          <Mail size={18} className="muted" />
        </div>

        {sendFlash && (
          <div className={`flash ${sendFlash.kind === 'ok' ? 'flash-ok' : 'flash-error'}`}>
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
          <div className="panel" style={{ margin: 0, padding: 14 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 10 }}>
              খবর যুক্ত করুন (ঐচ্ছিক — নির্বাচিত {selectedPostIds.length} টি)
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                gap: 10,
                maxHeight: 220,
                overflowY: 'auto',
                paddingRight: 4,
              }}
            >
              {posts.map((post) => (
                <Checkbox
                  key={post.id}
                  checked={selectedPostIds.includes(post.id)}
                  onChange={(checked) => togglePost(post.id, checked)}
                >
                  <span style={{ fontSize: 13, lineHeight: 1.45 }}>{post.title}</span>
                </Checkbox>
              ))}
            </div>
          </div>
        )}

        <div className="form-actions" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="submit" className="btn btn-primary" disabled={sending || counts.active === 0}>
            <Send size={15} />
            <span>{sending ? 'পাঠানো হচ্ছে…' : `${counts.active} জন সক্রিয় সাবস্ক্রাইবারকে পাঠান`}</span>
          </button>
        </div>
      </form>

      {/* Subscribers list */}
      <section className="panel">
        <div className="panel-head">
          <h2>সাবস্ক্রাইবার তালিকা</h2>
          <span className="muted small">{items.length} টি ফলাফল</span>
        </div>

        <div className="filters" style={{ marginBottom: 14 }}>
          <FloatingField label="ইমেইল বা নাম খুঁজুন">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder=" "
            />
          </FloatingField>
          <div className="range-chips" style={{ marginLeft: 'auto' }}>
            {(['', 'active', 'unsubscribed'] as const).map((st) => (
              <button
                key={st || 'all'}
                type="button"
                className={`chip${filter === st ? ' is-active' : ''}`}
                onClick={() => setFilter(st)}
              >
                {st === '' ? `সব (${counts.all})` : `${STATUS_LABEL[st]} (${counts[st]})`}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="flash flash-error">{error}</div>}

        {loading ? (
          <PageSkeleton />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ইমেইল</th>
                  <th>নাম</th>
                  <th>অবস্থা</th>
                  <th>তারিখ</th>
                  <th className="cell-actions">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty">
                      কোনো সাবস্ক্রাইবার পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td className="cell-title" data-label="ইমেইল">{item.email}</td>
                      <td data-label="নাম">{item.name || '—'}</td>
                      <td data-label="অবস্থা">
                        <span className={STATUS_BADGE[item.status]}>{STATUS_LABEL[item.status]}</span>
                      </td>
                      <td className="muted" data-label="তারিখ">{formatDate(item.createdAt)}</td>
                      <td className="cell-actions" data-label="অ্যাকশন">
                        <button
                          type="button"
                          className="link-btn danger"
                          aria-label="সাবস্ক্রাইবার মুছুন"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 size={14} />
                          মুছুন
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
