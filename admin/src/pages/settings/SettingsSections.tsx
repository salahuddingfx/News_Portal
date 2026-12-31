import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowRightLeft, ArrowUp, Trash2 } from 'lucide-react'
import Checkbox from '../../components/Checkbox'
import FloatingField from '../../components/FloatingField'
import ListEditor, { type Col } from '../../components/settings/ListEditor'
import { FileUploader } from '../../components/FileUploader'

export type Bag = Record<string, any>

const ICON_OPTIONS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter / X' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'instagram', label: 'Instagram' },
]

const AD_SLOTS: Array<{ key: string; label: string; hint: string }> = [
  {
    key: 'banner',
    label: 'টপ ব্যানার (হোম, টপিক, আর্টিকেল, ট্যাগ, লোকেশন ও সার্চ পেজের উপরে)',
    hint: 'সাজেস্টেড সাইজ: ৯৭০×৯০ px। মোবাইলে উচ্চতা ৫৬ px, তাই গুরুত্বপূর্ণ লেখা মাঝখানে রাখুন। ছবি নিজে থেকে ফিট হবে, কাটবে না।',
  },
  {
    key: 'homeInline',
    label: 'হোম — ডান পাশের বিজ্ঞাপন (শুধু ডেস্কটপ)',
    hint: 'সাজেস্টেড সাইজ: ৩০০×২৫০ px। মোবাইলে এই স্লট দেখায় না।',
  },
  {
    key: 'articleSidebar',
    label: 'আর্টিকেল, টপিক ও ট্যাগ পেজের সাইডবার (উপরের)',
    hint: 'সাজেস্টেড সাইজ: ৩০০×২৫০ বা ৩৩৬×২৮০ px। প্রস্থ অনুযায়ী ছবি নিজে থেকে ছোট-বড় হবে; খুব লম্বা ছবি দিলে জায়গা বাড়বে। সার্চ পেজে এই স্লট দেখায় না।',
  },
  {
    key: 'sidebarBottom',
    label: 'টপিক ও ট্যাগ পেজের সাইডবার (নিচের)',
    hint: 'সাজেস্টেড সাইজ: ৩০০×২৫০ px (বা ৭২৮×৯০ px)। আর্টিকেল ও সার্চ পেজে এই স্লট দেখায় না।',
  },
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

/* ------------------------------ shared fields ------------------------------ */

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <FloatingField label={label}>{children}</FloatingField>
}

function Text({
  label,
  value,
  onChange,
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
      <input type={type} value={value} placeholder=" " onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

/* -------------------------------- sections -------------------------------- */

export function BrandSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const set = (k: string) => (v: string) => onChange({ ...value, [k]: v })

  return (
    <div className="stack">
      <div className="form-grid">
        <div>
          <FileUploader
            label="লোগো (লাইট মোড)"
            value={value.logoLight ?? ''}
            onChange={set('logoLight')}
            onRemove={() => set('logoLight')('')}
            hint="হালকা ব্যাকগ্রাউন্ডে দেখানো হবে"
            previewBg="#ffffff"
          />
        </div>
        <div>
          <FileUploader
            label="লোগো (ডার্ক মোড)"
            value={value.logoDark ?? ''}
            onChange={set('logoDark')}
            onRemove={() => set('logoDark')('')}
            hint="গাঢ় ব্যাকগ্রাউন্ডে দেখানো হবে"
            previewBg="#111111"
          />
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

export function NavSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const cats: Bag[] = Array.isArray(value.categories) ? value.categories : []
  const more: Bag[] = Array.isArray(value.more) ? value.more : []

  return (
    <div className="stack">
      <section>
        <h2>প্রধান মেনু (কালো বার)</h2>
        <ListEditor
          rows={navCatsToEditor(cats)}
          cols={navCatCols}
          addLabel="নতুন মেনু আইটেম"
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
          addLabel="আইটেম যোগ"
          onChange={(rows) => onChange({ ...value, more: rows })}
          onAdd={() => onChange({ ...value, more: [...more, { name: 'নতুন', href: '/about', enabled: true }] })}
        />
      </section>
    </div>
  )
}

export function FooterSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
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
        <p className="muted small">
          এখানে দেওয়া লিংক ফুটারের আইকন, “ফেসবুক পেজ” লিংক, যোগাযোগ পেজ ও আর্টিকেলের Facebook ফলো বাটনে ব্যবহার হবে।
          Facebook লিংক এখানে বদলালে অন্য সেকশনেও অটোমেটিক সিঙ্ক হবে।
        </p>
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

export function ContactSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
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

export function VideoSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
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
          addLabel="ভিডিও যোগ করুন"
          empty="কোনো ভিডিও নেই — সেকশনে “শীঘ্রই যুক্ত হবে” দেখাবে।"
          onChange={(rows) => onChange({ ...value, items: rows })}
          onAdd={() => onChange({ ...value, items: [...items, { id: '', title: '' }] })}
        />
      </section>
    </div>
  )
}

function AdSlotEditor({ slot, value, onChange }: { slot: { key: string; label: string; hint: string }; value: Bag; onChange: (v: Bag) => void }) {
  const ad: Bag = value[slot.key] ?? { enabled: false, html: '', image: '', href: '' }
  const set = (k: string, v: unknown) => onChange({ ...value, [slot.key]: { ...ad, [k]: v } })

  return (
    <section className="cat-edit" style={{ marginBottom: 14 }}>
      <Checkbox
        checked={Boolean(ad.enabled)}
        onChange={(enabled) => set('enabled', enabled)}
      >
        {slot.label}
      </Checkbox>
      <span className="muted small">{slot.hint}</span>
      <FloatingField label="বিজ্ঞাপনের HTML কোড (AdSense, অ্যানিমেটেড ভিডিও ইত্যাদি)">
        <textarea
          className="mono"
          rows={3}
          value={ad.html ?? ''}
          placeholder=" "
          onChange={(e) => set('html', e.target.value)}
        />
      </FloatingField>
      <span className="muted small">
        ছবির চেয়ে HTML কোড থাকলে সেটিই দেখানো হবে। ছবি: JPG/PNG/WEBP (স্বয়ংক্রিয়ভাবে WebP হয়), GIF ও SVG (অ্যানিমেশনসহ অপরিবর্তিত থাকে)।
        ভিডিও (MP4) চাইলে HTML কোড ঘরে ওয়েব লিংকের ভিডিও এমবেড করুন।
      </span>
      <FileUploader
        label="বিজ্ঞাপনের ছবি (HTML না থাকলে এটি দেখানো হবে)"
        value={ad.image ?? ''}
        onChange={(url) => set('image', url)}
        onRemove={() => set('image', '')}
        hint="আপলোড করলে URL নিচের ঘরেও বসবে; নিচে সরাসরি লিংকও দেওয়া যায়।"
      />
      <div className="form-grid">
        <FloatingField label="অথবা ছবির URL">
          <input
            type="text"
            value={ad.image ?? ''}
            placeholder=" "
            onChange={(e) => set('image', e.target.value)}
          />
        </FloatingField>
        <FloatingField label="ছবিতে ক্লিক করলে যে লিংকে যাবে">
          <input
            type="text"
            value={ad.href ?? ''}
            placeholder=" "
            onChange={(e) => set('href', e.target.value)}
          />
        </FloatingField>
      </div>
    </section>
  )
}

export function AdsSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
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

export function TeamSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const groups: Bag[] = Array.isArray(value.groups) ? value.groups : []
  const [moveState, setMoveState] = useState<Record<number, { memberIdx: number; targetGroup: number }>>({})

  function setGroup(index: number, next: Bag) {
    onChange({ ...value, groups: groups.map((g, i) => (i === index ? next : g)) })
  }

  function moveGroup(from: number, to: number) {
    if (to < 0 || to >= groups.length || from === to) return
    const next = [...groups]
    const [picked] = next.splice(from, 1)
    next.splice(to, 0, picked)
    onChange({ ...value, groups: next })
  }

  function moveMember(fromGroup: number, memberIdx: number, toGroup: number) {
    if (fromGroup === toGroup || toGroup < 0 || toGroup >= groups.length) return
    const srcMembers: Bag[] = Array.isArray(groups[fromGroup]?.members) ? [...groups[fromGroup].members] : []
    if (memberIdx < 0 || memberIdx >= srcMembers.length) return
    const [member] = srcMembers.splice(memberIdx, 1)
    const dstMembers: Bag[] = Array.isArray(groups[toGroup]?.members) ? [...groups[toGroup].members, member] : [member]
    const next = groups.map((g, i) => {
      if (i === fromGroup) return { ...g, members: srcMembers }
      if (i === toGroup) return { ...g, members: dstMembers }
      return g
    })
    onChange({ ...value, groups: next })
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
      {groups.map((group, gi) => {
        const members: Bag[] = Array.isArray(group.members) ? group.members : []
        const mv = moveState[gi] ?? {
          memberIdx: 0,
          targetGroup: gi === 0 ? 1 : 0,
        }
        return (
          <section key={gi} className="panel" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
              <strong style={{ fontSize: 15 }}>
                গ্রুপ {gi + 1}: {group.title || 'নামহীন গ্রুপ'} ({members.length} জন)
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={gi === 0}
                  title="গ্রুপ উপরে নিন"
                  onClick={() => moveGroup(gi, gi - 1)}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={gi === groups.length - 1}
                  title="গ্রুপ নিচে নিন"
                  onClick={() => moveGroup(gi, gi + 1)}
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="link-btn danger"
                  onClick={() => onChange({ ...value, groups: groups.filter((_, i) => i !== gi) })}
                >
                  <Trash2 size={14} />
                  গ্রুপ মুছুন
                </button>
              </div>
            </div>

            <div className="form-grid" style={{ marginBottom: 10 }}>
              <Text label="গ্রুপের শিরোনাম" value={group.title ?? ''} onChange={(v) => setGroup(gi, { ...group, title: v })} />
              <Text label="ছোট শিরোনাম (ঐচ্ছিক)" value={group.subtitle ?? ''} onChange={(v) => setGroup(gi, { ...group, subtitle: v })} />
            </div>

            <ListEditor
              rows={members}
              cols={memberCols}
              addLabel="সদস্য যোগ"
              onChange={(rows) => setGroup(gi, { ...group, members: rows })}
              onAdd={() =>
                setGroup(gi, {
                  ...group,
                  members: [
                    ...members,
                    { slug: `member-${Date.now()}`, name: '', role: '', image: '', bio: '' },
                  ],
                })
              }
            />

            {groups.length > 1 && members.length > 0 && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: '1px solid var(--line)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span className="muted small" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <ArrowRightLeft size={14} /> সদস্য অন্য গ্রুপে নিন:
                </span>
                <select
                  value={Math.min(mv.memberIdx, members.length - 1)}
                  onChange={(e) =>
                    setMoveState((prev) => ({
                      ...prev,
                      [gi]: { ...mv, memberIdx: Number(e.target.value) },
                    }))
                  }
                  style={{ maxWidth: 240 }}
                >
                  {members.map((m, mi) => (
                    <option key={mi} value={mi}>
                      {m.name || `সদস্য ${mi + 1}`}
                    </option>
                  ))}
                </select>
                <span className="muted small">→</span>
                <select
                  value={mv.targetGroup === gi ? (gi === 0 ? 1 : 0) : mv.targetGroup}
                  onChange={(e) =>
                    setMoveState((prev) => ({
                      ...prev,
                      [gi]: { ...mv, targetGroup: Number(e.target.value) },
                    }))
                  }
                  style={{ maxWidth: 240 }}
                >
                  {groups.map((tg, ti) =>
                    ti === gi ? null : (
                      <option key={ti} value={ti}>
                        {tg.title || `গ্রুপ ${ti + 1}`}
                      </option>
                    )
                  )}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    const mIdx = Math.min(mv.memberIdx, members.length - 1)
                    const tIdx = mv.targetGroup === gi ? (gi === 0 ? 1 : 0) : mv.targetGroup
                    moveMember(gi, mIdx, tIdx)
                  }}
                >
                  গ্রুপে নিন
                </button>
              </div>
            )}
          </section>
        )
      })}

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

export function AboutSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const set = (k: string) => (v: string) => onChange({ ...value, [k]: v })
  return (
    <div className="stack">
      <div className="form-grid">
        <Text label="পেজের শিরোনাম" value={value.heading ?? ''} onChange={set('heading')} />
        <Text label="নিচের ট্যাগলাইন" value={value.tagline ?? ''} onChange={set('tagline')} />
      </div>
      <Field label="পেজের মূল লেখা (প্রতি লাইনে একটি অনুচ্ছেদ)">
        <textarea
          rows={14}
          value={value.paragraphs ?? ''}
          placeholder=" "
          onChange={(e) => set('paragraphs')(e.target.value)}
        />
      </Field>
      <p className="muted small">
        প্রতিটি অনুচ্ছেদ আলাদা লাইনে লিখুন। নিচে একটি লাইন খালি রাখলে অতিরিক্ত ফাঁকা জায়গা তৈরি হবে না।
      </p>
    </div>
  )
}

const openingCols: Col[] = [
  { key: 'title', label: 'পদের নাম', placeholder: 'সংবাদ প্রতিবেদক' },
  { key: 'type', label: 'ধরন', placeholder: 'পূর্ণকালীন / খণ্ডকালীন' },
  { key: 'location', label: 'স্থান', placeholder: 'কক্সবাজার' },
  { key: 'deadline', label: 'শেষ তারিখ', placeholder: '১৫ জানুয়ারি ২০২৭' },
  { key: 'description', label: 'কাজের বিবরণ (প্রতি লাইনে একটি পয়েন্ট)', type: 'textarea' },
  { key: 'requirements', label: 'যোগ্যতা ও শর্ত (প্রতি লাইনে একটি)', type: 'textarea' },
]

export function CareerSection({ value, onChange }: { value: Bag; onChange: (v: Bag) => void }) {
  const set = (k: string) => (v: string) => onChange({ ...value, [k]: v })
  const openings: Bag[] = Array.isArray(value.openings) ? value.openings : []

  return (
    <div className="stack">
      <div className="form-grid">
        <Text label="হিরো শিরোনাম (লোগোর নিচে)" value={value.heroTitle ?? ''} onChange={set('heroTitle')} />
        <Text label="প্রধান শিরোনাম" value={value.heading ?? ''} onChange={set('heading')} />
        <div className="span-2">
          <Field label="ভূমিকার লেখা (প্রতি লাইনে একটি অনুচ্ছেদ)">
            <textarea
              rows={8}
              value={value.intro ?? ''}
              placeholder=" "
              onChange={(e) => set('intro')(e.target.value)}
            />
          </Field>
        </div>
        <Text
          label="আবেদনের ইমেইল (খালি রাখলে ব্র্যান্ডের ক্যারিয়ার ইমেইল ব্যবহৃত হবে)"
          value={value.applyEmail ?? ''}
          onChange={set('applyEmail')}
          type="email"
        />
        <Text label="নিয়োগ তালিকার শিরোনাম" value={value.openingsTitle ?? ''} onChange={set('openingsTitle')} />
        <div className="span-2">
          <Text label="কোনো পদ খালি না থাকলে যা দেখাবে" value={value.emptyOpenings ?? ''} onChange={set('emptyOpenings')} />
        </div>
        <div className="span-2">
          <Text label="নিচের অতিরিক্ত নোট (ঐচ্ছিক)" value={value.note ?? ''} onChange={set('note')} />
        </div>
      </div>

      <section>
        <h2>চলমান নিয়োগ বিজ্ঞপ্তি (পদসমূহ)</h2>
        <p className="muted small">
          প্রতিটি পদের জন্য নাম, ধরন, স্থান, শেষ তারিখ, কাজের বিবরণ ও যোগ্যতা লিখুন। পেজে এগুলো আলাদা কার্ড আকারে দেখাবে।
        </p>
        <ListEditor
          rows={openings}
          cols={openingCols}
          addLabel="নতুন পদ যোগ করুন"
          empty="কোনো পদ যোগ করা হয়নি — ক্যারিয়ার পেজে “খালি নেই” বার্তা দেখাবে।"
          onChange={(rows) => onChange({ ...value, openings: rows })}
          onAdd={() =>
            onChange({
              ...value,
              openings: [
                ...openings,
                { title: '', type: '', location: '', deadline: '', description: '', requirements: '' },
              ],
            })
          }
        />
      </section>
    </div>
  )
}
