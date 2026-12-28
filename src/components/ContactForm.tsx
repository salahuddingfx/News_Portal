'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'

const INPUT_CLASS =
  'w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1a1a1a] text-black dark:text-white focus:outline-none focus:border-[#D12026]'

/** Public contact form — posts to /api/contact (stored in the CMS inbox). */
export default function ContactForm({ email }: { email: string }) {
  const [name, setName] = useState('')
  const [fromEmail, setFromEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('') // honeypot
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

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
    if (message.trim().length < 5) {
      setError('আপনার বার্তা অন্তত ৫ অক্ষরের হতে হবে।')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: fromEmail.trim(),
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(data.error || 'বার্তা পাঠানো যায়নি — আবার চেষ্টা করুন।')
        return
      }
      setDone(true)
      setName('')
      setFromEmail('')
      setSubject('')
      setMessage('')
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
            <p className="font-semibold">আপনার বার্তা পাঠানো হয়েছে।</p>
            <p className="text-sm mt-1">সম্পাদনা দল শীঘ্রই আপনার সাথে যোগাযোগ করবে। ধন্যবাদ।</p>
          </div>
        </div>
        <button type="button" className="btn-primary w-full" onClick={() => setDone(false)}>
          আরেকটি বার্তা পাঠান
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
        placeholder="আপনার ইমেইল *"
        autoComplete="email"
        maxLength={190}
        required
        className={INPUT_CLASS}
      />
      <input
        type="text"
        name="subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="বিষয় (ঐচ্ছিক)"
        maxLength={200}
        className={INPUT_CLASS}
      />
      <textarea
        name="message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={5}
        placeholder="আপনার বার্তা *"
        maxLength={5000}
        required
        className={INPUT_CLASS}
      />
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
        {busy ? 'পাঠানো হচ্ছে…' : 'পাঠান'}
      </button>
      <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
        সরাসরি ইমেইল করতে চাইলে{' '}
        <a href={`mailto:${email}`} className="text-[#D12026] underline">
          {email}
        </a>{' '}
        ব্যবহার করুন।
      </p>
    </form>
  )
}
