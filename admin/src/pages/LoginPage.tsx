import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../api'
import Checkbox from '../components/Checkbox'
import FloatingField from '../components/FloatingField'
import PasswordInput from '../components/PasswordInput'
import { useToast } from '../toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const state = location.state as { from?: { pathname: string }; notice?: string } | null
  const notice = state?.notice

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(username, password, remember)
      toast.success('লগইন সফল হয়েছে।')
      navigate(state?.from?.pathname || '/', { replace: true })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'লগইন ব্যর্থ হয়েছে।'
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
          <span className="brand-sub">কন্টেন্ট ম্যানেজমেন্ট</span>
        </div>
        {notice && <div className="flash flash-success">{notice}</div>}
        {error && <div className="flash flash-error">{error}</div>}
        <form onSubmit={handleSubmit} className="stack">
          <FloatingField label="ইউজারনেম বা ইমেইল">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder=" "
              required
            />
          </FloatingField>
          <FloatingField label="পাসওয়ার্ড">
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              required
            />
          </FloatingField>
          <div className="login-row">
            <Checkbox
              className="remember-row"
              checked={remember}
              onChange={setRemember}
              ariaLabel="মনে রাখুন"
            >
              মনে রাখুন
            </Checkbox>
            <Link className="forgot-link" to="/forgot-password">
              পাসওয়ার্ড ভুলে গেছেন?
            </Link>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'লগইন হচ্ছে…' : 'লগইন'}
          </button>
        </form>
        <p className="login-hint">
          “মনে রাখুন” বেছে নিলে এই ব্রাউজারে ৩০ দিন লগইন থাকবে; না নিলে ব্রাউজার বন্ধ হলে লগআউট হয়ে যাবে।
        </p>
      </div>
    </div>
  )
}
