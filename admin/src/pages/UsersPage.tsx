import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  createUser,
  deleteUser,
  listRoles,
  listUsers,
  updateUser,
  type RoleItem,
  type UserItem,
} from '../api'
import AvatarUploader from '../components/AvatarUploader'
import Checkbox from '../components/Checkbox'
import FloatingField from '../components/FloatingField'
import PasswordInput from '../components/PasswordInput'
import UserAvatar from '../components/UserAvatar'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

interface Draft {
  username: string
  displayName: string
  email: string
  avatar: string
  password: string
  roleId: number | ''
  isActive: boolean
}

const EMPTY: Draft = {
  username: '',
  displayName: '',
  email: '',
  avatar: '',
  password: '',
  roleId: '',
  isActive: true,
}

function defaultRoleId(roles: RoleItem[]): number | '' {
  return roles.find((r) => !r.isSystem)?.id ?? roles[0]?.id ?? ''
}

function formatDate(value: string | null) {
  return value ? value.slice(0, 16) : '—'
}

export default function UsersPage() {
  const toast = useToast()
  const [users, setUsers] = useState<UserItem[]>([])
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [busy, setBusy] = useState(false)

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true)
    Promise.all([listUsers(), listRoles()])
      .then(([userData, roleData]) => {
        setUsers(userData.items)
        setRoles(roleData.items)
        setError('')
        setDraft((prev) =>
          prev.roleId === '' ? { ...prev, roleId: defaultRoleId(roleData.items) } : prev
        )
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'তালিকা লোড করা যায়নি।'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  useLiveEvents(['user.*', 'role.*'], () => load(true))

  function resetForm(roleList: RoleItem[] = roles) {
    setEditingId(null)
    setDraft({ ...EMPTY, roleId: defaultRoleId(roleList) })
  }

  function fail(err: unknown) {
    const message = err instanceof Error ? err.message : 'কাজটি সম্পন্ন হয়নি।'
    setError(message)
    toast.error(message)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setFlash('')

    const username = draft.username.trim()
    if (!username) {
      setError('ইউজারনেম দিন।')
      toast.error('ইউজারনেম দিন।')
      return
    }
    if (editingId === null && draft.password.length < 6) {
      setError('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      toast.error('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      return
    }
    if (draft.password !== '' && draft.password.length < 6) {
      setError('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      toast.error('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।')
      return
    }
    if (draft.roleId === '') {
      setError('একটি রোল নির্বাচন করুন।')
      toast.error('একটি রোল নির্বাচন করুন।')
      return
    }

    setBusy(true)
    try {
      if (editingId === null) {
        await createUser({
          username,
          password: draft.password,
          display_name: draft.displayName.trim(),
          email: draft.email.trim(),
          avatar: draft.avatar.trim(),
          role_id: draft.roleId,
          is_active: draft.isActive,
        })
        setFlash('নতুন ব্যবহারকারী যোগ হয়েছে।')
        toast.success('নতুন ব্যবহারকারী যোগ হয়েছে।')
      } else {
        await updateUser(editingId, {
          username,
          display_name: draft.displayName.trim(),
          email: draft.email.trim(),
          avatar: draft.avatar.trim(),
          role_id: draft.roleId,
          is_active: draft.isActive,
          ...(draft.password ? { password: draft.password } : {}),
        })
        setFlash('ব্যবহারকারীর তথ্য আপডেট হয়েছে।')
        toast.success('ব্যবহারকারীর তথ্য আপডেট হয়েছে।')
      }
      resetForm()
      load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(item: UserItem) {
    setEditingId(item.id)
    setDraft({
      username: item.username,
      displayName: item.displayName,
      email: item.email || '',
      avatar: item.avatar || '',
      password: '',
      roleId: item.roleId ?? '',
      isActive: item.isActive,
    })
    setError('')
    setFlash('')
  }

  async function handleDelete(item: UserItem) {
    if (item.isSelf) return
    if (!window.confirm(`“${item.displayName || item.username}” ব্যবহারকারীকে মুছে ফেলবেন?`)) {
      return
    }
    setError('')
    setFlash('')
    try {
      await deleteUser(item.id)
      if (editingId === item.id) resetForm()
      setFlash('ব্যবহারকারী মুছে ফেলা হয়েছে।')
      toast.success('ব্যবহারকারী মুছে ফেলা হয়েছে।')
      load()
    } catch (err) {
      fail(err)
    }
  }

  const editingItem = editingId !== null ? users.find((u) => u.id === editingId) : null

  return (
    <>
      <header className="page-head">
        <div>
          <h1>ব্যবহারকারী</h1>
          <p className="muted small" style={{ margin: 0 }}>
            অ্যাডমিন প্যানেলের অ্যাকাউন্ট, রোল ও সক্রিয়/নিষ্ক্রিয় অবস্থা।
          </p>
        </div>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <div className="two-col">
        <section className="panel">
          <h2>ব্যবহারকারীর তালিকা</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ব্যবহারকারী</th>
                  <th>রোল</th>
                  <th>অবস্থা</th>
                  <th>শেষ লগইন</th>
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
                {!loading && users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty">
                      কোনো ব্যবহারকারী নেই।
                    </td>
                  </tr>
                )}
                {users.map((item) => (
                  <tr key={item.id}>
                    <td data-label="ব্যবহারকারী">
                      <div className="user-cell">
                        <UserAvatar name={item.displayName || item.username} src={item.avatar} />
                        <div className="user-cell-info">
                          <div className="cell-title">
                            {item.displayName || item.username}
                            {item.isSelf && <span className="muted small"> (আপনি)</span>}
                          </div>
                          <div className="muted small mono">@{item.username}</div>
                          <div className="muted small">{item.email || 'ইমেইল নেই'}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="রোল">{item.roleName || <span className="muted">রোল নেই</span>}</td>
                    <td data-label="অবস্থা">
                      <span className={`badge ${item.isActive ? 'badge-active' : 'badge-inactive'}`}>
                        {item.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                      </span>
                    </td>
                    <td className="muted small" data-label="শেষ লগইন">{formatDate(item.lastLoginAt)}</td>
                    <td className="cell-actions">
                      <button type="button" className="link-btn" onClick={() => startEdit(item)}>
                        সম্পাদনা
                      </button>
                      {!item.isSelf && (
                        <button
                          type="button"
                          className="link-btn danger"
                          onClick={() => handleDelete(item)}
                        >
                          মুছুন
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>{editingItem ? `সম্পাদনা: ${editingItem.username}` : 'নতুন ব্যবহারকারী'}</h2>
          <form className="stack" onSubmit={handleSubmit}>
            <AvatarUploader
              name={draft.displayName || draft.username || 'ব্যবহারকারী'}
              value={draft.avatar}
              onChange={(avatar) => setDraft((prev) => ({ ...prev, avatar }))}
              label="প্রোফাইল ছবি"
            />
            <FloatingField label="ইউজারনেম *">
              <input
                type="text"
                value={draft.username}
                onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                placeholder=" "
                autoComplete="off"
                required
              />
            </FloatingField>
            <FloatingField label="প্রদর্শিত নাম">
              <input
                type="text"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                placeholder=" "
              />
            </FloatingField>
            <FloatingField label="ইমেইল (পাসওয়ার্ড রিসেটের জন্য)">
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                placeholder=" "
                autoComplete="off"
              />
            </FloatingField>
            <FloatingField
              label={editingId === null ? 'পাসওয়ার্ড *' : 'নতুন পাসওয়ার্ড (ফাঁকা রাখলে অপরিবর্তিত)'}
            >
              <PasswordInput
                value={draft.password}
                onChange={(password) => setDraft((prev) => ({ ...prev, password }))}
                placeholder=" "
                autoComplete="new-password"
                required={editingId === null}
              />
            </FloatingField>
            <FloatingField label="রোল *">
              <select
                value={draft.roleId}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    roleId: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                required
              >
                {roles.length === 0 && <option value="">কোনো রোল নেই</option>}
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                    {role.isSystem ? ' (সিস্টেম)' : ''}
                  </option>
                ))}
              </select>
            </FloatingField>
            <Checkbox
              className="check-row"
              checked={draft.isActive}
              onChange={(isActive) => setDraft({ ...draft, isActive })}
            >
              অ্যাকাউন্ট সক্রিয়
            </Checkbox>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? 'সংরক্ষণ হচ্ছে…' : editingId === null ? 'যোগ করুন' : 'আপডেট করুন'}
              </button>
              {editingId !== null && (
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => resetForm()}
                  disabled={busy}
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </>
  )
}
