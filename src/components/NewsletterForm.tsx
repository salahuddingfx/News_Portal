'use client'

import { useState, type FormEvent } from 'react'
import { Mail, CheckCircle2 } from 'lucide-react'

export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email.trim()) return

    setStatus('submitting')
    setMessage('')

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website }),
      })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; already?: boolean; error?: string }
      if (!res.ok) {
        setStatus('error')
        setMessage(data.error || 'সাবস্ক্রাইব করা যায়নি — আবার চেষ্টা করুন।')
        return
      }
      setStatus('success')
      setMessage(
        data.already
          ? 'আপনি ইতিমধ্যেই আমাদের নিউজলেটারে যুক্ত আছেন।'
          : 'ধন্যবাদ! আপনার ইমেইলে নিশ্চিতকরণ বার্তা পাঠানো হয়েছে।'
      )
      setEmail('')
    } catch {
      setStatus('error')
      setMessage('নেটওয়ার্ক সমস্যা — পরে আবার চেষ্টা করুন।')
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#15171c] p-4 sm:p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#D12026]/10 text-[#D12026] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[18px] font-bold text-[#2F343F] dark:text-white leading-snug">
              নিউজলেটার সাবস্ক্রাইব করুন
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              কক্সবাজার ও দেশের সর্বশেষ গুরুত্বপূর্ণ খবর সরাসরি আপনার ইমেইলে পান।
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto md:min-w-[380px]">
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="আপনার ইমেইল ঠিকানা"
            aria-label="নিউজলেটার ইমেইল"
            className="flex-1 min-w-0 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0e1014] px-3.5 py-2 text-sm text-[#2F343F] dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-[#D12026]"
          />
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="rounded-lg bg-[#D12026] hover:bg-[#b51b20] disabled:opacity-60 text-white text-sm font-bold px-5 py-2 transition-colors whitespace-nowrap"
          >
            {status === 'submitting' ? 'পাঠানো হচ্ছে…' : 'সাবস্ক্রাইব'}
          </button>
        </form>
      </div>

      {status === 'success' && (
        <p className="mt-2.5 flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </p>
      )}
      {status === 'error' && (
        <p className="mt-2.5 text-sm text-[#D12026]">{message}</p>
      )}
    </div>
  )
}
