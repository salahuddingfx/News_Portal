import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Checkbox from '../components/Checkbox'
import FloatingField from '../components/FloatingField'
import {
  createRole,
  deleteRole,
  listRoles,
  updateRole,
  type PermissionDef,
  type RoleItem,
} from '../api'
import { useLiveEvents } from '../live'
import { useToast } from '../toast'

interface Draft {
  name: string
  description: string
  permissions: string[]
}

const EMPTY: Draft = { name: '', description: '', permissions: [] }

export default function RolesPage() {
  const toast = useToast()
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [catalog, setCatalog] = useState<PermissionDef[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [busy, setBusy] = useState(false)

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true)
    listRoles()
      .then((data) => {
        setRoles(data.items)
        setCatalog(data.catalog)
        setError('')
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'রোল লোড করা যায়নি।'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  useLiveEvents(['role.*', 'user.*'], () => load(true))

  function fail(err: unknown) {
    const message = err instanceof Error ? err.message : 'কাজটি সম্পন্ন হয়নি।'
    setError(message)
    toast.error(message)
  }

  function resetForm() {
    setEditingId(null)
    setDraft(EMPTY)
  }

  function togglePermission(key: string) {
    setDraft((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((k) => k !== key)
        : [...prev.permissions, key],
    }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setFlash('')

    if (!draft.name.trim()) {
      setError('রোলের নাম দিন।')
      toast.error('রোলের নাম দিন।')
      return
    }

    setBusy(true)
    try {
      // Send permissions in catalog order to keep displays tidy.
      const ordered = catalog
        .map((p) => p.key)
        .filter((key) => draft.permissions.includes(key))
      const payload = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        permissions: ordered,
      }
      if (editingId === null) {
        await createRole(payload)
        setFlash('নতুন রোল তৈরি হয়েছে।')
        toast.success('নতুন রোল তৈরি হয়েছে।')
      } else {
        await updateRole(editingId, payload)
        setFlash('রোল আপডেট হয়েছে।')
        toast.success('রোল আপডেট হয়েছে।')
      }
      resetForm()
      load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(role: RoleItem) {
    if (role.isSystem) return
    setEditingId(role.id)
    setDraft({
      name: role.name,
      description: role.description,
      permissions: [...role.permissions],
    })
    setError('')
    setFlash('')
  }

  async function handleDelete(role: RoleItem) {
    if (role.isSystem) return
    if (!window.confirm(`“${role.name}” রোলটি মুছে ফেলবেন?`)) return
    setError('')
    setFlash('')
    try {
      await deleteRole(role.id)
      if (editingId === role.id) resetForm()
      setFlash('রোল মুছে ফেলা হয়েছে।')
      toast.success('রোল মুছে ফেলা হয়েছে।')
      load()
    } catch (err) {
      fail(err)
    }
  }

  const editingRole = editingId !== null ? roles.find((r) => r.id === editingId) : null

  return (
    <>
      <header className="page-head">
        <div>
          <h1>রোল ও অনুমতি</h1>
          <p className="muted small" style={{ margin: 0 }}>
            প্রতিটি রোলে কোন কোন কাজের অনুমতি থাকবে তা নির্ধারণ করুন (RBAC)।
          </p>
        </div>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <div className="two-col">
        <section className="panel">
          <h2>রোলের তালিকা</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>রোল</th>
                  <th>ধরন</th>
                  <th>ব্যবহারকারী</th>
                  <th>অনুমতি</th>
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
                {!loading && roles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty">
                      কোনো রোল নেই।
                    </td>
                  </tr>
                )}
                {roles.map((role) => (
                  <tr key={role.id}>
                    <td data-label="রোল">
                      <div className="cell-title">{role.name}</div>
                      {role.description && <div className="muted small">{role.description}</div>}
                      <div className="muted small mono">{role.slug}</div>
                    </td>
                    <td data-label="ধরন">
                      {role.isSystem ? (
                        <span className="badge badge-system">সিস্টেম</span>
                      ) : (
                        <span className="badge badge-custom">{role.name}</span>
                      )}
                    </td>
                    <td data-label="ব্যবহারকারী">{role.userCount}</td>
                    <td data-label="অনুমতি">{role.permissions.length}</td>
                    <td className="cell-actions">
                      {role.isSystem ? (
                        <span className="muted small">লক করা</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="link-btn"
                            onClick={() => startEdit(role)}
                          >
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            className="link-btn danger"
                            onClick={() => handleDelete(role)}
                          >
                            মুছুন
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>{editingRole ? `সম্পাদনা: ${editingRole.name}` : 'নতুন রোল'}</h2>
          <form className="stack" onSubmit={handleSubmit}>
            <FloatingField label="রোলের নাম *">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder=" "
                required
              />
            </FloatingField>
            <FloatingField label="বর্ণনা (ঐচ্ছিক)">
              <input
                type="text"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder=" "
              />
            </FloatingField>
            <div className="field-label">অনুমতি</div>
            <div className="perm-grid">
              {catalog.map((perm) => (
                <Checkbox
                  key={perm.key}
                  className="perm-item"
                  checked={draft.permissions.includes(perm.key)}
                  onChange={() => togglePermission(perm.key)}
                >
                  <span className="perm-label">{perm.label}</span>
                  <span className="perm-key mono">{perm.key}</span>
                </Checkbox>
              ))}
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? 'সংরক্ষণ হচ্ছে…' : editingId === null ? 'তৈরি করুন' : 'আপডেট করুন'}
              </button>
              {editingId !== null && (
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={resetForm}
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
