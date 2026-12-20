import { useEffect, useState, type FormEvent } from 'react'
import { getSettings, saveSetting, uploadFile, type SettingsBag } from '../api'
import ListEditor, { type Col } from '../components/settings/ListEditor'

type Bag = Record<string, any>
type Tab = 'brand' | 'nav' | 'footer' | 'contact' | 'videos' | 'ads' | 'team'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'brand', label: 'ব্র্যান্ড ও লোগো' },
  { id: 'nav', label: 'নেভিগেশন' },
  { id: 'footer', label: 'ফুটার' },
  { id: 'contact', label: 'যোগাযোগ' },
  { id: 'videos', label: 'ভিডিও' },
  { id: 'ads', label: 'বিজ্ঞাপন' },
  { id: 'team', label: 'টিম' },
]

const ICON_OPTIONS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter / X' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'instagram', label: 'Instagram' },
]

const AD_SLOTS: Array<{ key: string; label: string }> = [
  { key: 'banner', label: 'টপ ব্যানার (সব পেজের উপরে)' },
  { key: 'homeInline', label: 'হোম — ডান পাশের বড় বিজ্ঞাপন' },
  { key: 'articleSidebar', label: 'আর্টিকেল সাইডবার (উপরের)' },
  { key: 'sidebarBottom', label: 'আর্টিকেল সাইডবার (নিচের)' },
]

/* --------------------------- editor conversions --------------------------- */

const navCatCols: Col[] = [
  { key: 'name', label: 'নাম' },
  { key: 'href', label: 'লিংক', placeholder: '/topic/জাতীয়' },
  { key: 'subcategories', label: 'সাবমেনু (প্রতি লাইনে একটি)', type: 'textarea' },
  { key: 'enabled', label: 'দেখান', type: 'check' },
]

function navCatsToEditor(cats: Bag[] = []) {
  return cats.map((c) => ({
    name: c.name ?? '',
    href: c.href ?? '',
    subcategories: Array.isArray(c.subcategories) ? c.subcategories.join('\n') : '',
    enabled: c.enabled !== false,
  }))
}

function navCatsFromEditor(rows: Array<Record<string, unknown>>, prev: Bag[] = []) {
  return rows.map((r, i) => ({
    name: String(r.name ?? ''),
    slug: prev[i]?.slug ?? `cat-${i}`,
    href: String(r.href ?? ''),
    subcategories: String(r.subcategories ?? '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    enabled: r.enabled !== false,
  }))
}

const navMoreCols: Col[] = [
  { key: 'name', label: 'নাম' },
  { key: 'href', label: 'লিংক', placeholder: '/about' },
  { key: 'enabled', label: 'দেখান', type: 'check' },
]

/* --------------------------------- page ---------------------------------- */

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsBag | null>(null)
  const [tab, setTab] = useState<Tab>('brand')
  const [flash, setFlash] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getSettings()
      .then((data) => setSettings(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function slice(): Bag {
    return (settings?.[tab] as Bag) ?? {}
  }

  function patch(next: Bag) {
    setSettings((prev) => ({ ...(prev ?? {}), [tab]: next }))
  }

  async function handleSave(event?: FormEvent) {
    event?.preventDefault()
    if (!settings) return
    setBusy(true)
    setError('')
    setFlash('')
    try {
      await saveSetting(tab, settings[tab] ?? {})
      setFlash('সংরক্ষণ হয়েছে — সাইটে প্রভাব ফেলতে কয়েক মিনিট লাগবে।')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="loading">লোড হচ্ছে…</div>
  if (!settings) return <div className="flash flash-error">{error || 'সেটিংস পাওয়া যায়নি।'}</div>

  return (
    <>
      <header className="page-head">
        <h1>সাইট সেটিংস</h1>
        <button type="button" className="btn btn-primary" onClick={() => handleSave()} disabled={busy}>
          {busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
        </button>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <div className="filters">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn ${tab === t.id ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              setTab(t.id)
              setFlash('')
              setError('')
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form className="panel" onSubmit={handleSave}>
        {tab === 'brand' && <BrandSection value={slice()} onChange={patch} />}
        {tab === 'nav' && <NavSection value={slice()} onChange={patch} />}
        {tab === 'footer' && <FooterSection value={slice()} onChange={patch} />}
        {tab === 'contact' && <ContactSection value={slice()} onChange={patch} />}
        {tab === 'videos' && <VideoSection value={slice()} onChange={patch} />}
        {tab === 'ads' && <AdsSection value={slice()} onChange={patch} />}
        {tab === 'team' && <TeamSection value={slice()} onChange={patch} />}

        <div className="form-actions" style={{ marginTop: 18 }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
          </button>
          <span className="muted small">প্রতিটি ট্যাব আলাদাভাবে সংরক্ষিত হয়।</span>
        </div>
      </form>
    </>
  )
}

/* -------------------------------- sections -------------------------------- */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label>
      {label}
      {children}
    </label>
  )
}

function Text({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <Field label={label}>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

function BrandSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const set = (k: string) => (v: string) => onChange({ ...value, [k]: v })
  const pick = (k: string) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try {
        set(k)(await uploadFile(file))
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে।')
      }
    }
    input.click()
  }

  return (
    <div className="stack">
      <div className="form-grid">
        <div>
          <p style={{ margin: '0 0 5px', fontSize: 14.5, fontWeight: 600 }}>লোগো (লাইট মোড)</p>
          {value.logoLight ? <img src={value.logoLight} alt="" style={{ maxHeight: 70, borderRadius: 8, border: '1px solid var(--line)', background: '#fff', padding: 4, display: 'block', marginBottom: 6 }} /> : null}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={() => pick('logoLight')}>ছবি বেছে নিন…</button>
            {value.logoLight && <button type="button" className="btn btn-ghost" onClick={() => set('logoLight')('')}>মুছুন</button>}
          </div>
        </div>
        <div>
          <p style={{ margin: '0 0 5px', fontSize: 14.5, fontWeight: 600 }}>লোগো (ডার্ক মোড)</p>
          {value.logoDark ? <img src={value.logoDark} alt="" style={{ maxHeight: 70, borderRadius: 8, border: '1px solid var(--line)', background: '#111', padding: 4, display: 'block', marginBottom: 6 }} /> : null}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={() => pick('logoDark')}>ছবি বেছে নিন…</button>
            {value.logoDark && <button type="button" className="btn btn-ghost" onClick={() => set('logoDark')('')}>মুছুন</button>}
          </div>
        </div>
        <Text label="সাইটের নাম (ইংরেজি)" value={value.siteName ?? ''} onChange={set('siteName')} />
        <Text label="সাইটের নাম (বাংলা)" value={value.siteNameBn ?? ''} onChange={set('siteNameBn')} />
        <Text label="ট্যাগলাইন" value={value.tagline ?? ''} onChange={set('tagline')} />
        <Text label="সম্পাদক ও প্রকাশক" value={value.editor ?? ''} onChange={set('editor')} />
        <Text label="সাধারণ ইমেইল" value={value.email ?? ''} onChange={set('email')} type="email" />
        <Text label="ক্যারিয়ার ইমেইল" value={value.careerEmail ?? ''} onChange={set('careerEmail')} type="email" />
        <div className="span-2">
          <Text label="ফেসবুক পেজ" value={value.facebook ?? ''} onChange={set('facebook')} placeholder="https://www.facebook.com/…" />
        </div>
      </div>
    </div>
  )
}

function NavSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const cats: Bag[] = Array.isArray(value.categories) ? value.categories : []
  const more: Bag[] = Array.isArray(value.more) ? value.more : []

  return (
    <div className="stack">
      <section>
        <h2>প্রধান মেনু (কালো বার)</h2>
        <ListEditor
          rows={navCatsToEditor(cats)}
          cols={navCatCols}
          addLabel="+ নতুন মেনু আইটেম"
          empty="কোনো মেনু নেই।"
          onChange={(rows) => onChange({ ...value, categories: navCatsFromEditor(rows, cats) })}
          onAdd={() =>
            onChange({
              ...value,
              categories: [
                ...cats,
                { name: 'নতুন আইটেম', slug: `cat-${cats.length}`, href: '/topic/নতুন', subcategories: [], enabled: true },
              ],
            })
          }
        />
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>“আরও” ড্রপডাউন</h2>
        <ListEditor
          rows={more.map((m) => ({ name: m.name ?? '', href: m.href ?? '', enabled: m.enabled !== false }))}
          cols={navMoreCols}
          addLabel="+ আইটেম যোগ"
          onChange={(rows) => onChange({ ...value, more: rows })}
          onAdd={() => onChange({ ...value, more: [...more, { name: 'নতুন', href: '/about', enabled: true }] })}
        />
      </section>
    </div>
  )
}

function FooterSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const editors: Bag[] = Array.isArray(value.editors) ? value.editors : []
  const links: Bag[] = Array.isArray(value.importantLinks) ? value.importantLinks : []
  const social: Bag[] = Array.isArray(value.social) ? value.social : []

  return (
    <div className="stack">
      <section>
        <h2>সম্পাদক তথ্য (লোগোর নিচে)</h2>
        <ListEditor
          rows={editors}
          cols={[
            { key: 'name', label: 'পদবি' },
            { key: 'value', label: 'নাম' },
          ]}
          onChange={(rows) => onChange({ ...value, editors: rows })}
          onAdd={() => onChange({ ...value, editors: [...editors, { name: 'সম্পাদক', value: '' }] })}
        />
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>দরকারি লিংক</h2>
        <ListEditor
          rows={links.map((l) => ({ name: l.name ?? '', href: l.href ?? '', enabled: l.enabled !== false }))}
          cols={[
            { key: 'name', label: 'নাম' },
            { key: 'href', label: 'লিংক' },
            { key: 'enabled', label: 'দেখান', type: 'check' },
          ]}
          onChange={(rows) => onChange({ ...value, importantLinks: rows })}
          onAdd={() => onChange({ ...value, importantLinks: [...links, { name: 'নতুন লিংক', href: '/about', enabled: true }] })}
        />
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>সোশ্যাল আইকন</h2>
        <ListEditor
          rows={social.map((s) => ({
            name: s.name ?? '',
            href: s.href ?? '',
            icon: s.icon ?? 'facebook',
            enabled: s.enabled !== false,
          }))}
          cols={[
            { key: 'name', label: 'নাম' },
            { key: 'href', label: 'লিংক' },
            { key: 'icon', label: 'আইকন', type: 'select', options: ICON_OPTIONS },
            { key: 'enabled', label: 'দেখান', type: 'check' },
          ]}
          onChange={(rows) => onChange({ ...value, social: rows })}
          onAdd={() =>
            onChange({ ...value, social: [...social, { name: 'Facebook', href: '', icon: 'facebook', enabled: true }] })
          }
        />
      </section>
    </div>
  )
}

function ContactSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const set = (k: string) => (v: string) => onChange({ ...value, [k]: v })
  return (
    <div className="form-grid">
      <div className="span-2">
        <Text label="ঠিকানা" value={value.address ?? ''} onChange={set('address')} />
      </div>
      <Text label="ফোন (খালি রাখলে দেখানো হবে না)" value={value.phone ?? ''} onChange={set('phone')} placeholder="01XXXXXXXXX" />
      <Text label="ইমেইল" value={value.email ?? ''} onChange={set('email')} type="email" />
      <Text label="ক্যারিয়ার ইমেইল" value={value.careerEmail ?? ''} onChange={set('careerEmail')} type="email" />
      <Text label="ফেসবুক পেজ" value={value.facebook ?? ''} onChange={set('facebook')} placeholder="https://…" />
    </div>
  )
}

function VideoSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const items: Bag[] = Array.isArray(value.items) ? value.items : []
  return (
    <div className="stack">
      <Text
        label="YouTube চ্যানেলের লিংক"
        value={value.channelUrl ?? ''}
        onChange={(v) => onChange({ ...value, channelUrl: v })}
        placeholder="https://www.youtube.com/@focuscoxsbazar"
      />
      <section>
        <h2>ভিডিও তালিকা (হোম “ভিডিও” সেকশন)</h2>
        <p className="muted small">
          প্রতিটি ভিডিওর YouTube ID দিন — <span className="mono">youtube.com/watch?v=XXXXXXXXXXX</span>-এর XXXXXXXXXXX অংশ।
        </p>
        <ListEditor
          rows={items}
          cols={[
            { key: 'id', label: 'ভিডিও ID', placeholder: 'dQw4w9WgXcQ' },
            { key: 'title', label: 'শিরোনাম' },
          ]}
          addLabel="+ ভিডিও যোগ করুন"
          empty="কোনো ভিডিও নেই — সেকশনে “শীঘ্রই যুক্ত হবে” দেখাবে।"
          onChange={(rows) => onChange({ ...value, items: rows })}
          onAdd={() => onChange({ ...value, items: [...items, { id: '', title: '' }] })}
        />
      </section>
    </div>
  )
}

function AdSlotEditor({ slot, value, onChange }: { slot: { key: string; label: string }; value: Bag; onChange: (v: Bag) => void }) {
  const ad: Bag = value[slot.key] ?? { enabled: false, html: '', image: '', href: '' }
  const set = (k: string, v: unknown) => onChange({ ...value, [slot.key]: { ...ad, [k]: v } })

  return (
    <section className="cat-edit" style={{ marginBottom: 14 }}>
      <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <input type="checkbox" style={{ width: 'auto' }} checked={Boolean(ad.enabled)} onChange={(e) => set('enabled', e.target.checked)} />
        <span>{slot.label}</span>
      </label>
      <label>
        বিজ্ঞাপনের HTML কোড (AdSense ইত্যাদি) — ছবির চেয়ে এটি থাকলে সেটিই দেখানো হবে
        <textarea
          className="mono"
          rows={3}
          value={ad.html ?? ''}
          placeholder={'<ins class="adsbygoogle" …></ins>'}
          onChange={(e) => set('html', e.target.value)}
        />
      </label>
      <div className="form-grid">
        <label>
          অথবা ছবির URL
          <input type="text" value={ad.image ?? ''} placeholder="https://…" onChange={(e) => set('image', e.target.value)} />
        </label>
        <label>
          ছবিতে ক্লিক করলে যে লিংকে যাবে
          <input type="text" value={ad.href ?? ''} placeholder="https://…" onChange={(e) => set('href', e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const input = document.createElement('input')
            input.type = 'file'
            input.accept = 'image/*'
            input.onchange = async () => {
              const file = input.files?.[0]
              if (!file) return
              try {
                set('image', await uploadFile(file))
              } catch (err) {
                window.alert(err instanceof Error ? err.message : 'আপলোড ব্যর্থ হয়েছে।')
              }
            }
            input.click()
          }}
        >
          ছবি আপলোড…
        </button>
        {ad.image ? <img src={ad.image} alt="" style={{ maxHeight: 50, borderRadius: 6, border: '1px solid var(--line)' }} /> : null}
      </div>
    </section>
  )
}

function AdsSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  return (
    <div>
      <p className="muted small" style={{ marginTop: 0 }}>
        প্রতিটি স্লটে আলাদা বিজ্ঞাপন দিন। HTML কোড থাকলে সেটিই (AdSense স্ক্রিপ্টসহ) চলবে, নাহলে ছবি+লিংক দেখাবে,
        কিছু না থাকলে আগের “বিজ্ঞাপন” placeholder থাকবে।
      </p>
      {AD_SLOTS.map((slot) => (
        <AdSlotEditor key={slot.key} slot={slot} value={value} onChange={onChange} />
      ))}
    </div>
  )
}

function TeamSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const groups: Bag[] = Array.isArray(value.groups) ? value.groups : []

  function setGroup(index: number, next: Bag) {
    onChange({ ...value, groups: groups.map((g, i) => (i === index ? next : g)) })
  }

  const memberCols: Col[] = [
    { key: 'name', label: 'নাম' },
    { key: 'role', label: 'পদবি' },
    { key: 'slug', label: 'স্লাগ (URL)', placeholder: 'hm-faridul-alam-shahin' },
    { key: 'image', label: 'ছবি', type: 'image' },
    { key: 'bio', label: 'জীবনী', type: 'textarea' },
  ]

  return (
    <div className="stack">
      {groups.map((group, gi) => (
        <section key={gi} className="panel" style={{ marginBottom: 0 }}>
          <div className="form-grid" style={{ marginBottom: 10 }}>
            <Text label="গ্রুপের শিরোনাম" value={group.title ?? ''} onChange={(v) => setGroup(gi, { ...group, title: v })} />
            <Text label="ছোট শিরোনাম (ঐচ্ছিক)" value={group.subtitle ?? ''} onChange={(v) => setGroup(gi, { ...group, subtitle: v })} />
          </div>
          <ListEditor
            rows={Array.isArray(group.members) ? group.members : []}
            cols={memberCols}
            addLabel="+ সদস্য যোগ"
            onChange={(rows) => setGroup(gi, { ...group, members: rows })}
            onAdd={() =>
              setGroup(gi, {
                ...group,
                members: [
                  ...(Array.isArray(group.members) ? group.members : []),
                  { slug: `member-${Date.now()}`, name: '', role: '', image: '', bio: '' },
                ],
              })
            }
          />
          <div style={{ marginTop: 10, textAlign: 'right' }}>
            <button
              type="button"
              className="link-btn danger"
              onClick={() => onChange({ ...value, groups: groups.filter((_, i) => i !== gi) })}
            >
              এই গ্রুপ মুছুন
            </button>
          </div>
        </section>
      ))}

      <button
        type="button"
        className="btn"
        onClick={() => onChange({ ...value, groups: [...groups, { title: 'নতুন গ্রুপ', subtitle: '', members: [] }] })}
      >
        + নতুন গ্রুপ যোগ করুন
      </button>
    </div>
  )
}
