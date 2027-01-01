import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarDays, ShieldCheck } from 'lucide-react'
import { updateProfile } from '../api'
import { useAuth } from '../auth'
import AvatarUploader from '../components/AvatarUploader'
import FloatingField from '../components/FloatingField'
import PasswordInput from '../components/PasswordInput'
import UserAvatar from '../components/UserAvatar'
import { useToast } from '../toast'

const PERM_LABELS: Record<string, string> = {
  'dashboard.view': 'ড্যাশবোর্ড দেখা',
  'posts.view': 'খবরের তালিকা দেখা',
  'posts.create': 'নতুন খবর যোগ করা',
  'posts.edit': 'খবর সম্পাদনা করা',
  'posts.delete': 'খবর মুছে ফেলা / ট্র্যাশ',
  'categories.manage': 'ক্যাটাগরি ব্যবস্থাপনা',
  'settings.manage': 'সাইট সেটিংস ও আপলোড',
  'users.manage': 'ব্যবহারকারী ব্যবস্থাপনা',
  'roles.manage': 'রোল ও অনুমতি ব্যবস্থাপনা',
}

const MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
]

function bn(value: string | number) {
  return String(value).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
}

function formatWhen(value?: string | null) {
  if (!value) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value)
  if (!match) return value
  const [, y, m, d, hh, mm] = match
  return `${bn(Number(d))} ${MONTHS[Number(m) - 1]} ${bn(y)}, ${bn(hh)}:${bn(mm)}`
}

export default function ProfilePage() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [username, setUsername] = useState(user?.username ?? '')
  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [avatar, setAvatar] = useState(user?.avatar ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

  if (!user) return null

  const display = user.displayName || user.username
  const permissions = user.permissions ?? []

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setFlash('')

    const cleanUsername = username.trim()
    if (cleanUsername.length < 3) {
      setError('ইউজারনেম অন্তত ৩ অক্ষরের হতে হবে।')
      toast.error('ইউজারনেম অন্তত ৩ অক্ষরের হতে হবে।')
      return
    }

    const wantsPassword = newPassword !== '' || confirmPassword !== '' || currentPassword !== ''
    if (wantsPassword) {
      if (!currentPassword) {
        setError('পাসওয়ার্ড বদলাতে বর্তমান পাসওয়ার্ড দিন।')
        toast.error('পাসওয়ার্ড বদলাতে বর্তমান পাসওয়ার্ড দিন।')
        return
      }
      if (newPassword.length < 6) {
        setError('নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
        toast.error('নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
        return
      }
      if (newPassword !== confirmPassword) {
        setError('নতুন পাসওয়ার্ড দুই জায়গায় একই হতে হবে।')
        toast.error('নতুন পাসওয়ার্ড দুই জায়গায় একই হতে হবে।')
        return
      }
    }

    setBusy(true)
    try {
      const res = await updateProfile({
        username: cleanUsername,
        display_name: displayName.trim(),
        email: email.trim(),
        avatar: avatar.trim(),
        ...(wantsPassword
          ? { current_password: currentPassword, new_password: newPassword }
          : {}),
      })
      setUsername(res.user.username)
      setDisplayName(res.user.displayName)
      setEmail(res.user.email ?? '')
      setAvatar(res.user.avatar ?? '')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      await refresh()
      const successMessage = res.passwordChanged
        ? 'প্রোফাইল ও পাসওয়ার্ড আপডেট হয়েছে — অন্য ডিভাইসের সেশন বন্ধ হয়েছে।'
        : 'প্রোফাইল আপডেট হয়েছে।'
      setFlash(successMessage)
      toast.success(successMessage)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'প্রোফাইল আপডেট ব্যর্থ হয়েছে।'
      setError(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>প্রোফাইল ও নিরাপত্তা</h1>
          <p className="muted small" style={{ margin: 0 }}>
            আপনার অ্যাকাউন্টের তথ্য, অনুমতি ও পাসওয়ার্ড দেখুন এবং পরিবর্তন করুন।
          </p>
        </div>
        <Link className="btn btn-ghost" to="/dashboard">
          <ArrowLeft size={15} aria-hidden="true" />
          ড্যাশবোর্ড
        </Link>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <div className="two-col">
        <section className="panel">
          <div className="profile-hero">
            <UserAvatar name={display} src={user.avatar} size="xl" />
            <div className="profile-hero-id">
              <h2>{display}</h2>
              <div className="muted small mono">@{user.username}</div>
              <div className="muted small">{user.email || 'ইমেইল যোগ করা হয়নি'}</div>
              <span className="badge badge-system">{user.roleName || 'রোল নেই'}</span>
            </div>
          </div>

          <div className="profile-info-grid">
            <div className="profile-info-card">
              <span className="profile-info-label">
                <CalendarDays size={13} /> শেষ লগইন
              </span>
              <strong>{formatWhen(user.lastLoginAt)}</strong>
            </div>
            <div className="profile-info-card">
              <span className="profile-info-label">
                <CalendarDays size={13} /> অ্যাকাউন্ট তৈরি
              </span>
              <strong>{formatWhen(user.createdAt)}</strong>
            </div>
            <div className="profile-info-card">
              <span className="profile-info-label">
                <ShieldCheck size={13} /> অবস্থা
              </span>
              <span>
                <span className="badge badge-active">সক্রিয়</span>
              </span>
            </div>
            <div className="profile-info-card">
              <span className="profile-info-label">মোট অনুমতি</span>
              <strong>{bn(permissions.length)} টি</strong>
            </div>
          </div>

          <div className="profile-perms">
            <h2>আপনার অনুমতিসমূহ</h2>
            {permissions.length === 0 ? (
              <div className="muted small">এই রোলে কোনো অনুমতি নেই।</div>
            ) : (
              <div className="perm-chips">
                {permissions.map((key) => (
                  <span key={key} className="perm-chip" title={key}>
                    {PERM_LABELS[key] || key}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <h2>তথ্য ও পাসওয়ার্ড</h2>
          <form className="stack" onSubmit={handleSubmit}>
            <AvatarUploader
              name={displayName || username || 'ব্যবহারকারী'}
              value={avatar}
              onChange={setAvatar}
              label="প্রোফাইল ছবি"
            />
            <FloatingField label="প্রদর্শিত নাম">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder=" "
              />
            </FloatingField>
            <FloatingField label="ইউজারনেম *">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder=" "
                required
              />
            </FloatingField>
            <FloatingField label="ইমেইল (পাসওয়ার্ড রিসেটের জন্য)">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder=" "
              />
            </FloatingField>
            <p className="muted small" style={{ margin: 0 }}>
              পাসওয়ার্ড ভুলে গেলে এই ইমেইলে রিসেট লিংক পাঠানো হবে। ফাঁকা রাখলে ফিচারটি কাজ করবে না।
            </p>

            <div className="profile-divider">
              <span>পাসওয়ার্ড পরিবর্তন (ঐচ্ছিক)</span>
            </div>

            <FloatingField label="বর্তমান পাসওয়ার্ড">
              <PasswordInput
                value={currentPassword}
                onChange={setCurrentPassword}
                placeholder=" "
                autoComplete="current-password"
              />
            </FloatingField>
            <FloatingField label="নতুন পাসওয়ার্ড">
              <PasswordInput
                value={newPassword}
                onChange={setNewPassword}
                placeholder=" "
                autoComplete="new-password"
              />
            </FloatingField>
            <FloatingField label="নতুন পাসওয়ার্ড আবার লিখুন">
              <PasswordInput
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder=" "
                autoComplete="new-password"
              />
            </FloatingField>
            <p className="muted small" style={{ margin: 0 }}>
              পাসওয়ার্ড বদলালে অন্য সব ডিভাইসের সেশন বন্ধ হয়ে যাবে; এই সেশন চালু থাকবে।
            </p>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? 'সংরক্ষণ হচ্ছে…' : 'আপডেট করুন'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  )
}
