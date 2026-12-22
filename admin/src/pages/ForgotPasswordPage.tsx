import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { forgotPassword } from '../api'
import FloatingField from '../components/FloatingField'

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    const value = identifier.trim()
    if (!value) {
      setError('ইউজারনেম বা ইমেইল দিন।')
      return
    }
    setBusy(true)
    try {
      const res = await forgotPassword(value)
      setMessage(res.message || 'রিসেট লিংক পাঠানো হয়েছে।')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অনুরোধ পাঠানো যায়নি।')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-mark">ফোকাস কক্সবাজার</span>
          <span className="brand-sub">পাসওয়ার্ড রিসেট</span>
        </div>
        {message && (
          <div className="flash flash-success">
            <MailCheck size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
            {message}
          </div>
        )}
        {error && <div className="flash flash-error">{error}</div>}
        {!message && (
          <>
            <p className="login-hint" style={{ marginBottom: 14 }}>
              আপনার অ্যাকাউন্টের ইউজারনেম বা ইমেইল লিখুন। ইমেইল সংরক্ষিত থাকলে সেখানে ৩০ মিনিটের জন্য
              বৈধ একটি রিসেট লিংক পাঠানো হবে।
            </p>
            <form onSubmit={handleSubmit} className="stack">
              <FloatingField label="ইউজারনেম বা ইমেইল">
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  placeholder="যেমন: admin"
                  required
                  autoFocus
                />
              </FloatingField>
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'পাঠানো হচ্ছে…' : 'রিসেট লিংক পাঠান'}
              </button>
            </form>
          </>
        )}
        <div className="login-alt">
          <Link className="back-link" to="/login">
            <ArrowLeft size={15} /> লগইনে ফিরে যান
          </Link>
        </div>
        <p className="login-hint" style={{ marginTop: 12 }}>
          ইমেইল সংরক্ষিত না থাকলে বা মেইল না পৌঁছালে অ্যাডমিনের সাথে যোগাযোগ করুন অথবা সার্ভারে
          <span className="mono login-code">php bin/reset-password.php</span> চালান।
        </p>
      </div>
    </div>
  )
}
