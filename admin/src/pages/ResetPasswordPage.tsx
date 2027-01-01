import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react'
import { resetPassword } from '../api'
import FloatingField from '../components/FloatingField'
import PasswordInput from '../components/PasswordInput'
import { useToast } from '../toast'

export default function ResetPasswordPage() {
  const toast = useToast()
  const [params] = useSearchParams()
  const token = (params.get('token') || '').trim()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      toast.error('নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      return
    }
    if (password !== confirm) {
      setError('নতুন পাসওয়ার্ড দুই জায়গায় একই হতে হবে।')
      toast.error('নতুন পাসওয়ার্ড দুই জায়গায় একই হতে হবে।')
      return
    }
    setBusy(true)
    try {
      await resetPassword(token, password)
      setDone(true)
      setPassword('')
      setConfirm('')
      toast.success('পাসওয়ার্ড রিসেট হয়েছে।')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'পাসওয়ার্ড রিসেট করা যায়নি।'
      setError(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-mark">ফোকাস কক্সবাজার</span>
          <span className="brand-sub">নতুন পাসওয়ার্ড নির্ধারণ</span>
        </div>

        {done ? (
          <>
            <div className="flash flash-success">
              <CheckCircle2 size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              পাসওয়ার্ড রিসেট হয়েছে। সব পুরোনো সেশন বন্ধ হয়ে গেছে — নতুন পাসওয়ার্ড দিয়ে লগইন করুন।
            </div>
            <Link
              className="btn btn-primary btn-block"
              to="/login"
              state={{ notice: 'পাসওয়ার্ড রিসেট হয়েছে — নতুন পাসওয়ার্ড দিয়ে লগইন করুন।' }}
            >
              লগইনে যান
            </Link>
          </>
        ) : !token ? (
          <>
            <div className="flash flash-error">
              <KeyRound size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              রিসেট লিংকটি অবৈধ — টোকেন পাওয়া যায়নি।
            </div>
            <Link className="btn btn-primary btn-block" to="/forgot-password">
              নতুন রিসেট লিংক চান
            </Link>
          </>
        ) : (
          <>
            <p className="login-hint" style={{ marginBottom: 14 }}>
              আপনার নতুন পাসওয়ার্ড লিখুন। রিসেট সম্পন্ন হলে সব ডিভাইস থেকে লগআউট হয়ে যাবে।
            </p>
            {error && <div className="flash flash-error">{error}</div>}
            <form onSubmit={handleSubmit} className="stack">
              <FloatingField label="নতুন পাসওয়ার্ড">
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  placeholder=" "
                  autoComplete="new-password"
                  required
                />
              </FloatingField>
              <FloatingField label="নতুন পাসওয়ার্ড আবার লিখুন">
                <PasswordInput
                  value={confirm}
                  onChange={setConfirm}
                  placeholder=" "
                  autoComplete="new-password"
                  required
                />
              </FloatingField>
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'সংরক্ষণ হচ্ছে…' : 'পাসওয়ার্ড রিসেট করুন'}
              </button>
            </form>
          </>
        )}

        <div className="login-alt">
          <Link className="back-link" to="/login">
            <ArrowLeft size={15} /> লগইনে ফিরে যান
          </Link>
        </div>
      </div>
    </div>
  )
}
