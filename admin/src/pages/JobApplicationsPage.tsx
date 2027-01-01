import { useCallback, useEffect, useState } from 'react'
import { Briefcase, Download, ExternalLink, FileText, Mail, MailOpen, Phone, Trash2 } from 'lucide-react'
import {
  deleteApplication,
  downloadApplicationCv,
  listApplications,
  updateApplication,
  type ApplicationItem,
  type ApplicationStatus,
} from '../api'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  new: 'নতুন',
  reviewed: 'দেখা হয়েছে',
  shortlisted: 'শর্টলিস্ট',
  rejected: 'বাতিল',
}

const STATUS_BADGE: Record<ApplicationStatus, string> = {
  new: 'badge badge-trash',
  reviewed: 'badge badge-custom',
  shortlisted: 'badge badge-publish',
  rejected: 'badge badge-trash',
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

function formatSize(bytes: number): string {
  if (!bytes) return ''
  const kb = bytes / 1024
  const label = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`
  return label.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
}

export default function JobApplicationsPage() {
  const toast = useToast()
  const [items, setItems] = useState<ApplicationItem[]>([])
  const [counts, setCounts] = useState({ all: 0, new: 0, reviewed: 0, shortlisted: 0, rejected: 0 })
  const [filter, setFilter] = useState<'' | ApplicationStatus>('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)

  const load = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true)
      listApplications(filter)
        .then((data) => {
          setItems(data.items)
          setCounts(data.counts)
          setError('')
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'আবেদন লোড করা যায়নি।'))
        .finally(() => setLoading(false))
    },
    [filter]
  )

  useEffect(load, [load])

  useLiveEvents(['contact.*'], () => load(true))

  const selected = items.find((item) => item.id === selectedId) ?? null

  async function openApplication(app: ApplicationItem) {
    setSelectedId(app.id)
    if (app.status === 'new') {
      try {
        await updateApplication(app.id, 'reviewed')
        load(true)
      } catch {
        /* opening still works; status refreshes on the next load */
      }
    }
  }

  async function setStatus(app: ApplicationItem, status: ApplicationStatus) {
    try {
      await updateApplication(app.id, status)
      toast.success(`অবস্থা “${STATUS_LABEL[status]}” করা হয়েছে।`)
      load(true)
    } catch (err) {
      const text = err instanceof Error ? err.message : 'অবস্থা পরিবর্তন ব্যর্থ হয়েছে।'
      setError(text)
      toast.error(text)
    }
  }

  async function handleDelete(app: ApplicationItem) {
    if (!window.confirm('এই আবেদন ও সংরক্ষিত সিভি স্থায়ীভাবে মুছে ফেলবেন?')) return
    try {
      await deleteApplication(app.id)
      if (selectedId === app.id) setSelectedId(null)
      toast.success('আবেদনটি মুছে ফেলা হয়েছে।')
      load(true)
    } catch (err) {
      const text = err instanceof Error ? err.message : 'ডিলিট ব্যর্থ হয়েছে।'
      setError(text)
      toast.error(text)
    }
  }

  async function handleDownload(app: ApplicationItem) {
    setDownloading(true)
    setError('')
    try {
      await downloadApplicationCv(app.id, app.cvName || `cv-${app.id}.pdf`)
      toast.success('সিভি ডাউনলোড শুরু হয়েছে।')
    } catch (err) {
      const text = err instanceof Error ? err.message : 'সিভি ডাউনলোড করা যায়নি।'
      setError(text)
      toast.error(text)
    } finally {
      setDownloading(false)
    }
  }

  const tabs: Array<{ key: '' | ApplicationStatus; label: string; count: number }> = [
    { key: '', label: 'সব', count: counts.all },
    { key: 'new', label: 'নতুন', count: counts.new },
    { key: 'reviewed', label: 'দেখা হয়েছে', count: counts.reviewed },
    { key: 'shortlisted', label: 'শর্টলিস্ট', count: counts.shortlisted },
    { key: 'rejected', label: 'বাতিল', count: counts.rejected },
  ]

  return (
    <>
      <header className="page-head">
        <div>
          <h1>চাকরির আবেদন</h1>
          <p className="muted small" style={{ margin: 0 }}>
            ক্যারিয়ার পেজের আবেদন ফর্ম থেকে আসা আবেদন ও সিভি (PDF) এখানে জমা থাকে। নতুন আবেদন এলে সাথে সাথে আপডেট হবে।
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
              <h2 style={{ margin: 0 }}>
                {selected.name} — {selected.jobTitle}
              </h2>
              <p className="muted small" style={{ margin: '4px 0 0', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <a href={`mailto:${selected.email}`}>{selected.email}</a>
                <span>
                  <Phone size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  {selected.phone}
                </span>
                <span>{formatDateTime(selected.createdAt)}</span>
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" disabled={downloading} onClick={() => void handleDownload(selected)}>
                <Download size={15} aria-hidden="true" /> সিভি ডাউনলোড (PDF)
                {selected.cvSize > 0 ? ` · ${formatSize(selected.cvSize)}` : ''}
              </button>
              <a className="btn" href={`mailto:${selected.email}?subject=${encodeURIComponent('আপনার আবেদন: ' + selected.jobTitle)}`}>
                <Mail size={15} aria-hidden="true" /> ইমেইল করুন
              </a>
              {(['reviewed', 'shortlisted', 'rejected'] as ApplicationStatus[])
                .filter((s) => s !== selected.status)
                .map((s) => (
                  <button key={s} type="button" className="btn" onClick={() => setStatus(selected, s)}>
                    {STATUS_LABEL[s]} হিসেবে চিহ্নিত করুন
                  </button>
                ))}
              <button type="button" className="btn btn-ghost" onClick={() => handleDelete(selected)}>
                <Trash2 size={15} aria-hidden="true" /> মুছুন
              </button>
            </div>
          </div>
          <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '14px 0' }} />
          <p className="muted small" style={{ margin: '0 0 8px' }}>
            <FileText size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />
            সংযুক্ত সিভি: {selected.cvName || 'cv.pdf'} {selected.cvSize > 0 ? `(${formatSize(selected.cvSize)})` : ''}
          </p>
          {selected.coverLetter ? (
            <p style={{ whiteSpace: 'pre-wrap', margin: 0, lineHeight: 1.8 }}>{selected.coverLetter}</p>
          ) : (
            <p className="muted small" style={{ margin: 0 }}>
              কোনো কভার লেটার লেখা হয়নি।
            </p>
          )}
        </section>
      )}

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>আবেদনকারী</th>
                <th>পদ</th>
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
                    এই তালিকায় কোনো আবেদন নেই।
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => void openApplication(app)}
                    style={{ cursor: 'pointer', fontWeight: app.status === 'new' ? 600 : 400 }}
                  >
                    <td data-label="আবেদনকারী">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {app.status === 'new' ? <Mail size={15} aria-hidden="true" /> : <MailOpen size={15} aria-hidden="true" />}
                        <div>
                          <div>{app.name}</div>
                          <div className="muted small">{app.email}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="পদ">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Briefcase size={14} aria-hidden="true" />
                        {app.jobTitle}
                      </div>
                    </td>
                    <td data-label="অবস্থা">
                      <span className={STATUS_BADGE[app.status]}>{STATUS_LABEL[app.status]}</span>
                    </td>
                    <td data-label="সময়">{formatDateTime(app.createdAt)}</td>
                    <td data-label="কাজ">
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="বিস্তারিত দেখুন"
                          onClick={(e) => {
                            e.stopPropagation()
                            void openApplication(app)
                          }}
                        >
                          দেখুন
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="সিভি ডাউনলোড"
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleDownload(app)
                          }}
                        >
                          <Download size={14} aria-hidden="true" />
                        </button>
                        <a
                          className="btn btn-ghost"
                          href={`mailto:${app.email}`}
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
                            void handleDelete(app)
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
