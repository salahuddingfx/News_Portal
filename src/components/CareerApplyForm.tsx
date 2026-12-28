'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle2, FileText, X } from 'lucide-react'

const INPUT_CLASS =
  'w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1a1a1a] text-black dark:text-white focus:outline-none focus:border-[#D12026]'
const MAX_CV_MB = 5

/** Public career application form — posts to /api/career/apply with a PDF CV. */
export default function CareerApplyForm({
  positions,
  email,
}: {
  positions: string[]
  email: string
}) {
  const [name, setName] = useState('')
  const [fromEmail, setFromEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [position, setPosition] = useState(positions[0] || 'সাধারণ আবেদন')
  const [cover, setCover] = useState('')
  const [cv, setCv] = useState<File | null>(null)
  const [website, setWebsite] = useState('') // honeypot
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  function pickCv(file: File | null) {
    setError('')
    if (!file) {
      setCv(null)
      return
    }
    if (!/\.pdf$/i.test(file.name)) {
      setError('শুধু PDF ফরম্যাটের সিভি আপলোড করুন।')
      return
    }
    if (file.size > MAX_CV_MB * 1024 * 1024) {
      setError(`সিভির আকার সর্বোচ্চ ${MAX_CV_MB} MB হতে পারবে।`)
      return
    }
    setCv(file)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (name.trim().length < 2) {
      setError('আপনার নাম অন্তত ২ অক্ষরের হতে হবে।')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail.trim())) {
      setError('সঠিক ইমেইল ঠিকানা দিন।')
      return
    }
    const digits = phone.replace(/\D+/g, '')
    if (digits.length < 6 || digits.length > 18) {
      setError('সঠিক মোবাইল নম্বর দিন।')
      return
    }
    if (!cv) {
      setError('সিভি (PDF) সংযুক্ত করুন।')
      return
    }
    setBusy(true)
    try {
      const form = new FormData()
      form.append('name', name.trim())
      form.append('email', fromEmail.trim())
      form.append('phone', phone.trim())
      form.append('job_title', position)
      form.append('cover_letter', cover.trim())
      form.append('website', website)
      form.append('cv', cv, cv.name)

      const res = await fetch('/api/career/apply', { method: 'POST', body: form })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(data.error || 'আবেদন পাঠানো যায়নি — আবার চেষ্টা করুন।')
        return
      }
      setDone(true)
      setName('')
      setFromEmail('')
      setPhone('')
      setPosition(positions[0] || 'সাধারণ আবেদন')
      setCover('')
      setCv(null)
    } catch {
      setError('সার্ভারের সাথে সংযোগ পাওয়া যায়নি — পরে আবার চেষ্টা করুন।')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/40 p-4 text-green-800 dark:text-green-300">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">আপনার আবেদন সফলভাবে জমা হয়েছে।</p>
            <p className="text-sm mt-1">
              সম্পাদনা দল আবেদনটি দেখে যোগ্য প্রার্থীদের সাথে ইমেইল বা ফোনে যোগাযোগ করবে। ধন্যবাদ।
            </p>
          </div>
        </div>
        <button type="button" className="btn-primary w-full" onClick={() => setDone(false)}>
          আরেকটি আবেদন করুন
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <input
          type="text"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="আপনার নাম *"
          autoComplete="name"
          maxLength={100}
          required
          className={INPUT_CLASS}
        />
        <input
          type="email"
          name="email"
          value={fromEmail}
          onChange={(e) => setFromEmail(e.target.value)}
          placeholder="ইমেইল *"
          autoComplete="email"
          maxLength={190}
          required
          className={INPUT_CLASS}
        />
        <input
          type="tel"
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="মোবাইল নম্বর *"
          autoComplete="tel"
          maxLength={40}
          required
          className={INPUT_CLASS}
        />
        <select
          name="job_title"
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          className={INPUT_CLASS}
          aria-label="আবেদনের পদ"
        >
          {(positions.length > 0 ? positions : ['সাধারণ আবেদন']).map((title) => (
            <option key={title} value={title}>
              {title}
            </option>
          ))}
        </select>
      </div>

      <textarea
        name="cover_letter"
        value={cover}
        onChange={(e) => setCover(e.target.value)}
        rows={4}
        placeholder="সংক্ষিপ্ত পরিচিতি / কভার লেটার (ঐচ্ছিক)"
        maxLength={5000}
        className={INPUT_CLASS}
      />

      <div>
        <label className="flex items-center gap-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 bg-[#F9F9F9] dark:bg-[#1a1a1a] px-4 py-3 cursor-pointer hover:border-[#D12026]">
          <FileText className="w-5 h-5 text-[#D12026] shrink-0" />
          <span className="flex-1 text-sm text-gray-600 dark:text-gray-300 truncate">
            {cv ? cv.name : `সিভি সংযুক্ত করুন (PDF, সর্বোচ্চ ${MAX_CV_MB} MB) *`}
          </span>
          {cv && (
            <button
              type="button"
              aria-label="সিভি সরান"
              className="text-gray-400 hover:text-[#D12026]"
              onClick={(e) => {
                e.preventDefault()
                setCv(null)
              }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <input
            type="file"
            name="cv"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => pickCv(e.target.files?.[0] || null)}
          />
        </label>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          শুধু PDF ফরম্যাটের সিভি গ্রহণ করা হয়। ফাইলটি শুধু সম্পাদনা দল দেখতে পাবে।
        </p>
      </div>

      {/* Honeypot field — hidden from people, bots fill it. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? 'পাঠানো হচ্ছে…' : 'আবেদন জমা দিন'}
      </button>
      {email && (
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          সরাসরি ইমেইল করতে চাইলে{' '}
          <a href={`mailto:${email}`} className="text-[#D12026] underline">
            {email}
          </a>{' '}
          ব্যবহার করুন।
        </p>
      )}
    </form>
  )
}
