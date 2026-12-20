import { uploadFile } from '../../api'

export interface Col {
  key: string
  label: string
  /** text (default) | textarea | check | select | image */
  type?: 'text' | 'textarea' | 'check' | 'select' | 'image'
  options?: Array<{ value: string; label: string }>
  placeholder?: string
}

interface Props {
  rows: Array<Record<string, unknown>>
  cols: Col[]
  onChange: (rows: Array<Record<string, unknown>>) => void
  addLabel?: string
  onAdd?: () => void
  empty?: string
}

/**
 * Generic reorderable row editor used by every settings list
 * (navbar items, footer links, videos, team members …).
 */
export default function ListEditor({ rows, cols, onChange, addLabel = '+ যোগ করুন', onAdd, empty = 'কিছু নেই।' }: Props) {
  function setRow(index: number, key: string, value: unknown) {
    const next = rows.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    onChange(next)
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= rows.length) return
    const next = [...rows]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  function remove(index: number) {
    onChange(rows.filter((_, i) => i !== index))
  }

  async function handleImage(index: number, file: File | undefined) {
    if (!file) return
    try {
      const url = await uploadFile(file)
      setRow(index, 'image', url)
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে।')
    }
  }

  if (rows.length === 0) {
    return (
      <div className="muted small" style={{ padding: '8px 0' }}>
        {empty}
      </div>
    )
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead>
          <tr>
            {cols.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
            <th style={{ textAlign: 'right' }}>ব্যবস্থা</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {cols.map((col) => (
                <td key={col.key}>
                  {col.type === 'check' ? (
                    <input
                      type="checkbox"
                      style={{ width: 'auto' }}
                      checked={Boolean(row[col.key])}
                      onChange={(e) => setRow(index, col.key, e.target.checked)}
                      aria-label={col.label}
                    />
                  ) : col.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      value={String(row[col.key] ?? '')}
                      placeholder={col.placeholder}
                      onChange={(e) => setRow(index, col.key, e.target.value)}
                    />
                  ) : col.type === 'select' ? (
                    <select
                      value={String(row[col.key] ?? '')}
                      onChange={(e) => setRow(index, col.key, e.target.value)}
                    >
                      {(col.options ?? []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : col.type === 'image' ? (
                    <div className="thumb-preview" style={{ minWidth: 150 }}>
                      {row[col.key] ? (
                        <img src={String(row[col.key])} alt="" style={{ maxHeight: 60 }} />
                      ) : null}
                      <input
                        type="file"
                        accept="image/*"
                        style={{ fontSize: 13, padding: '4px 6px' }}
                        onChange={(e) => handleImage(index, e.target.files?.[0])}
                      />
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={String(row[col.key] ?? '')}
                      placeholder={col.placeholder}
                      onChange={(e) => setRow(index, col.key, e.target.value)}
                    />
                  )}
                </td>
              ))}
              <td className="cell-actions">
                <button type="button" className="link-btn" onClick={() => move(index, -1)} title="উপরে">
                  ↑
                </button>
                <button type="button" className="link-btn" onClick={() => move(index, 1)} title="নিচে">
                  ↓
                </button>
                <button type="button" className="link-btn danger" onClick={() => remove(index)}>
                  মুছুন
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {onAdd && (
        <button type="button" className="btn" style={{ marginTop: 8 }} onClick={onAdd}>
          {addLabel}
        </button>
      )}
    </div>
  )
}
