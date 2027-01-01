import { useCallback, useEffect, useState } from 'react'
import { Mail, MailOpen, Reply, Trash2, ExternalLink } from 'lucide-react'
import {
  deleteContactMessage,
  listContactMessages,
  updateContactMessage,
  type ContactMessageItem,
  type ContactStatus,
} from '../api'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

const STATUS_LABEL: Record<ContactStatus, string> = {
  new: 'নতুন',
  read: 'পড়া হয়েছে',
  replied: 'উত্তর দেওয়া হয়েছে',
}

const STATUS_BADGE: Record<ContactStatus, string> = {
  new: 'badge badge-trash',
  read: 'badge badge-custom',
  replied: 'badge badge-publish',
}

function formatDateTime(value: string): string {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  const bn = '০১২৩৪৫৬৭৮৯'
  const digits = (s: string | number) => String(s).replace(/\d/g, (d) => bn[Number(d)])
  const months = ['জানু', 'ফেব', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']
  const d = date.getDate()
  const m = months[date.getMonth()]
  const y = date.getFullYear()
  const hh = date.getHours()
  const mm = String(date.getMinutes()).padStart(2, '0')
  const period = hh < 6 ? 'রাত' : hh < 12 ? 'সকাল' : hh < 16 ? 'দুপুর' : hh < 18 ? 'বিকেল' : hh < 20 ? 'সন্ধ্যা' : 'রাত'
  const hour12 = hh % 12 === 0 ? 12 : hh % 12
  return `${digits(d)} ${m} ${digits(y)}, ${period} ${digits(hour12)}:${digits(mm)}`
}

export default function ContactMessagesPage() {
  const toast = useToast()
  const [items, setItems] = useState<ContactMessageItem[]>([])
  const [counts, setCounts] = useState({ all: 0, new: 0, read: 0, replied: 0 })
  const [filter, setFilter] = useState<'' | ContactStatus>('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true)
      listContactMessages(filter)
        .then((data) => {
          setItems(data.items)
          setCounts(data.counts)
          setError('')
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'বার্তা লোড করা যায়নি।'))
        .finally(() => setLoading(false))
    },
    [filter]
  )

  useEffect(load, [load])

  useLiveEvents(['contact.*'], () => load(true))

  const selected = items.find((item) => item.id === selectedId) ?? null

  async function openMessage(message: ContactMessageItem) {
    setSelectedId(message.id)
    if (message.status === 'new') {
      try {
        await updateContactMessage(message.id, 'read')
        load(true)
      } catch {
        /* opening still works; status refreshes on the next load */
      }
    }
  }

  async function setStatus(message: ContactMessageItem, status: ContactStatus) {
    try {
      await updateContactMessage(message.id, status)
      toast.success(status === 'replied' ? 'উত্তর দেওয়া হয়েছে হিসেবে চিহ্নিত হয়েছে।' : status === 'new' ? 'নতুন হিসেবে রাখা হয়েছে।' : 'অবস্থা আপডেট হয়েছে।')
      load(true)
    } catch (err) {
      const text = err instanceof Error ? err.message : 'অবস্থা পরিবর্তন ব্যর্থ হয়েছে।'
      setError(text)
      toast.error(text)
    }
  }

  async function handleDelete(message: ContactMessageItem) {
    if (!window.confirm('বার্তাটি স্থায়ীভাবে মুছে ফেলবেন?')) return
    try {
      await deleteContactMessage(message.id)
      if (selectedId === message.id) setSelectedId(null)
      toast.success('বার্তাটি মুছে ফেলা হয়েছে।')
      load(true)
    } catch (err) {
      const text = err instanceof Error ? err.message : 'ডিলিট ব্যর্থ হয়েছে।'
      setError(text)
      toast.error(text)
    }
  }

  const tabs: Array<{ key: '' | ContactStatus; label: string; count: number }> = [
    { key: '', label: 'সব', count: counts.all },
    { key: 'new', label: 'নতুন', count: counts.new },
    { key: 'read', label: 'পড়া হয়েছে', count: counts.read },
    { key: 'replied', label: 'উত্তর দেওয়া হয়েছে', count: counts.replied },
  ]

  return (
    <>
      <header className="page-head">
        <div>
          <h1>যোগাযোগ বার্তা</h1>
          <p className="muted small" style={{ margin: 0 }}>
            যোগাযোগ পেজের ফর্ম থেকে আসা বার্তাগুলো এখানে জমা থাকে। নতুন বার্তা এলে সাথে সাথে আপডেট হবে।
          </p>
        </div>
      </header>

      {error && <div className="flash flash-error">{error}</div>}

      <div className="filters" style={{ alignItems: 'center' }}>
        {tabs.map((tab) => (
          <button
            key={tab.key || 'all'}
            type="button"
            className={`btn${filter === tab.key ? ' btn-primary' : ''}`}
            onClick={() => {
              setFilter(tab.key)
              setSelectedId(null)
            }}
          >
            {tab.label}
            <span style={{ marginLeft: 6, opacity: 0.8 }}>({tab.count})</span>
          </button>
        ))}
      </div>

      {selected && (
        <section className="panel" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div>
              <h2 style={{ margin: 0 }}>{selected.subject || 'যোগাযোগ ফর্ম বার্তা'}</h2>
              <p className="muted small" style={{ margin: '4px 0 0' }}>
                {selected.name} · <a href={`mailto:${selected.email}`}>{selected.email}</a> · {formatDateTime(selected.createdAt)}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a className="btn" href={`mailto:${selected.email}?subject=${encodeURIComponent('উত্তর: ' + (selected.subject || 'আপনার বার্তা'))}`}>
                <Reply size={15} aria-hidden="true" /> ইমেইল উত্তর দিন
              </a>
              {selected.status !== 'replied' && (
                <button type="button" className="btn" onClick={() => setStatus(selected, 'replied')}>
                  উত্তরের পর চিহ্নিত করুন
                </button>
              )}
              {selected.status !== 'new' && (
                <button type="button" className="btn" onClick={() => setStatus(selected, 'new')}>
                  নতুন হিসেবে রাখুন
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => handleDelete(selected)}>
                <Trash2 size={15} aria-hidden="true" /> মুছুন
              </button>
            </div>
          </div>
          <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '14px 0' }} />
          <p style={{ whiteSpace: 'pre-wrap', margin: 0, lineHeight: 1.8 }}>{selected.message}</p>
        </section>
      )}

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>প্রেরক</th>
                <th>বিষয়</th>
                <th>অবস্থা</th>
                <th>সময়</th>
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
                    এই তালিকায় কোনো বার্তা নেই।
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((message) => (
                  <tr
                    key={message.id}
                    onClick={() => void openMessage(message)}
                    style={{ cursor: 'pointer', fontWeight: message.status === 'new' ? 600 : 400 }}
                  >
                    <td data-label="প্রেরক">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {message.status === 'new' ? <Mail size={15} aria-hidden="true" /> : <MailOpen size={15} aria-hidden="true" />}
                        <div>
                          <div>{message.name}</div>
                          <div className="muted small">{message.email}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="বিষয়">
                      <div>{message.subject || '—'}</div>
                      <div className="muted small" style={{ maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {message.message}
                      </div>
                    </td>
                    <td data-label="অবস্থা">
                      <span className={STATUS_BADGE[message.status]}>{STATUS_LABEL[message.status]}</span>
                    </td>
                    <td data-label="সময়">{formatDateTime(message.createdAt)}</td>
                    <td data-label="কাজ">
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="বিস্তারিত দেখুন"
                          onClick={(e) => {
                            e.stopPropagation()
                            void openMessage(message)
                          }}
                        >
                          দেখুন
                        </button>
                        <a
                          className="btn btn-ghost"
                          href={`mailto:${message.email}`}
                          title="ইমেইল করুন"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="মুছুন"
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleDelete(message)
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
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
