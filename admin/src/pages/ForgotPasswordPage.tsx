import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MailCheck, RotateCcw } from 'lucide-react'
import { forgotPassword } from '../api'
import FloatingField from '../components/FloatingField'

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')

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
      setSentTo(value)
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
          <>
            <div className="flash flash-success">
              <MailCheck size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              {message}
            </div>
            <p className="login-hint" style={{ marginBottom: 14 }}>
              <strong>{sentTo}</strong> — এই তথ্যের সাথে মিলে যাওয়া অ্যাকাউন্ট থাকলে সেখানে একটি রিসেট লিংক পাঠানো
              হয়েছে। লিংকটি ৩০ মিনিট পর্যন্ত এবং একবারই ব্যবহার করা যাবে। মেইল না পেলে স্প্যাম/জাঙ্ক ফোল্ডার দেখুন।
            </p>
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                setMessage('')
                setError('')
                setIdentifier('')
              }}
            >
              <RotateCcw size={15} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              আবার পাঠান
            </button>
          </>
        )}

        {!message && (
          <>
            <p className="login-hint" style={{ marginBottom: 14 }}>
              আপনার অ্যাকাউন্টের ইউজারনেম বা ইমেইল লিখুন। ইমেইল সংরক্ষিত থাকলে সেখানে ৩০ মিনিটের জন্য
              বৈধ একটি রিসেট লিংক পাঠানো হবে।
            </p>
            {error && <div className="flash flash-error">{error}</div>}
            <form onSubmit={handleSubmit} className="stack">
              <FloatingField label="ইউজারনেম বা ইমেইল">
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  placeholder=" "
                  required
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
          ইমেইল সংরক্ষিত না থাকলে বা মেইল না পৌঁছালে অ্যাডমিনের সাথে যোগাযোগ করুন। সার্ভার থেকেও রিসেট করা যায়:{' '}
          <span className="mono login-code">php bin/reset-password.php</span>
        </p>
      </div>
    </div>
  )
}
