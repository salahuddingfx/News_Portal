import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import Checkbox from '../Checkbox'
import FloatingField from '../FloatingField'
import { FileUploader } from '../FileUploader'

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
export default function ListEditor({ rows, cols, onChange, addLabel = 'যোগ করুন', onAdd, empty = 'কিছু নেই।' }: Props) {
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

  if (rows.length === 0) {
    return (
      <div>
        <div className="muted small" style={{ padding: '8px 0' }}>
          {empty}
        </div>
        {onAdd && (
          <button type="button" className="btn" onClick={onAdd}>
            <Plus size={15} aria-hidden="true" />
            {addLabel}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="list-editor">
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
                <td
                  key={col.key}
                  data-label={col.label}
                  className={
                    col.type === 'textarea'
                      ? 'le-wide'
                      : col.type === 'image'
                      ? 'le-img'
                      : col.type === 'check'
                      ? 'le-check'
                      : undefined
                  }
                >
                  {col.type === 'check' ? (
                    <Checkbox
                      className="list-check"
                      checked={Boolean(row[col.key])}
                      onChange={(checked) => setRow(index, col.key, checked)}
                      ariaLabel={col.label}
                    />
                  ) : col.type === 'textarea' ? (
                    <FloatingField label={col.label}>
                      <textarea
                        rows={2}
                        value={String(row[col.key] ?? '')}
                        placeholder=" "
                        onChange={(e) => setRow(index, col.key, e.target.value)}
                      />
                    </FloatingField>
                  ) : col.type === 'select' ? (
                    <FloatingField label={col.label}>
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
                    </FloatingField>
                  ) : col.type === 'image' ? (
                    <div style={{ minWidth: 160 }}>
                      <FileUploader
                        compact
                        value={String(row[col.key] ?? '')}
                        onChange={(url) => setRow(index, col.key, url)}
                        onRemove={() => setRow(index, col.key, '')}
                      />
                    </div>
                  ) : (
                    <FloatingField label={col.label}>
                      <input
                        type="text"
                        value={String(row[col.key] ?? '')}
                        placeholder=" "
                        onChange={(e) => setRow(index, col.key, e.target.value)}
                      />
                    </FloatingField>
                  )}
                </td>
              ))}
              <td className="cell-actions">
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => move(index, -1)}
                  title="উপরে"
                  aria-label="উপরে"
                >
                  <ArrowUp size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => move(index, 1)}
                  title="নিচে"
                  aria-label="নিচে"
                >
                  <ArrowDown size={15} aria-hidden="true" />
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
          <Plus size={15} aria-hidden="true" />
          {addLabel}
        </button>
      )}
    </div>
  )
}
