import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { saveSetting } from '../../api'
import { useToast } from '../../toast'
import { useSettings } from './SettingsLayout'
import {
  AboutSection,
  AdsSection,
  BrandSection,
  CareerSection,
  ContactSection,
  FooterSection,
  NavSection,
  TeamSection,
  VideoSection,
  type Bag,
} from './SettingsSections'

export type SectionKey = 'brand' | 'nav' | 'footer' | 'contact' | 'videos' | 'ads' | 'team' | 'about' | 'career'

export const SECTIONS: Record<
  SectionKey,
  { title: string; description: string; render: (value: Bag, onChange: (v: Bag) => void) => ReactNode }
> = {
  brand: {
    title: 'ব্র্যান্ড ও লোগো',
    description: 'লোগো, সাইটের নাম, সম্পাদক ও যোগাযোগ তথ্য।',
    render: (value, onChange) => <BrandSection value={value} onChange={onChange} />,
  },
  nav: {
    title: 'নেভিগেশন',
    description: 'প্রধান মেনু বার ও “আরও” ড্রপডাউনের আইটেম।',
    render: (value, onChange) => <NavSection value={value} onChange={onChange} />,
  },
  footer: {
    title: 'ফুটার',
    description: 'সম্পাদক তথ্য, দরকারি লিংক ও সোশ্যাল আইকন।',
    render: (value, onChange) => <FooterSection value={value} onChange={onChange} />,
  },
  contact: {
    title: 'যোগাযোগ',
    description: 'যোগাযোগ পেজে দেখানো ঠিকানা, ফোন ও ইমেইল।',
    render: (value, onChange) => <ContactSection value={value} onChange={onChange} />,
  },
  videos: {
    title: 'ভিডিও',
    description: 'হোম পেজের “ভিডিও” সেকশনের YouTube চ্যানেল ও ভিডিও তালিকা।',
    render: (value, onChange) => <VideoSection value={value} onChange={onChange} />,
  },
  ads: {
    title: 'বিজ্ঞাপন',
    description: 'ব্যানার, হোম ইনলাইন ও আর্টিকেল সাইডবারের বিজ্ঞাপন স্লট।',
    render: (value, onChange) => <AdsSection value={value} onChange={onChange} />,
  },
  team: {
    title: 'টিম',
    description: 'টিম গ্রুপ ও সদস্যদের নাম, পদবি, ছবি ও জীবনী।',
    render: (value, onChange) => <TeamSection value={value} onChange={onChange} />,
  },
  about: {
    title: 'আমাদের সম্পর্কে',
    description: '“আমাদের সম্পর্কে” পেজের শিরোনাম, অনুচ্ছেদ ও ট্যাগলাইন।',
    render: (value, onChange) => <AboutSection value={value} onChange={onChange} />,
  },
  career: {
    title: 'ক্যারিয়ার',
    description: 'ক্যারিয়ার পেজের লেখা, আবেদনের ইমেইল ও চলমান নিয়োগ বিজ্ঞপ্তি (পদ, যোগ্যতা, শর্ত)।',
    render: (value, onChange) => <CareerSection value={value} onChange={onChange} />,
  },
}

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[]

export default function SettingsSectionPage({ section }: { section: SectionKey }) {
  const { settings } = useSettings()
  const toast = useToast()
  const meta = SECTIONS[section]
  const [value, setValue] = useState<Bag>(() => ((settings[section] as Bag) ?? {}))
  const baseline = useRef(JSON.stringify(settings[section] ?? {}))
  const [flash, setFlash] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Another admin/tab saved this section: adopt the new values only when the
  // form has no unsaved local edits (don't clobber what the user is typing).
  const incoming = settings[section]
  useEffect(() => {
    const next = (incoming as Bag) ?? {}
    const nextJson = JSON.stringify(next)
    if (JSON.stringify(value) === baseline.current && nextJson !== baseline.current) {
      baseline.current = nextJson
      setValue(next)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming])

  async function handleSave(event?: FormEvent) {
    event?.preventDefault()
    setBusy(true)
    setError('')
    setFlash('')
    try {
      await saveSetting(section, value)
      baseline.current = JSON.stringify(value)
      setFlash('সংরক্ষিত হয়েছে — সাইটে অটোমেটিক আপডেট হয়ে যাবে।')
      toast.success('সেটিংস সংরক্ষিত হয়েছে।')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।'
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
          <h1>{meta.title}</h1>
          <p className="muted small" style={{ margin: 0 }}>
            {meta.description}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => handleSave()} disabled={busy}>
          {busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
        </button>
      </header>

      {flash && <div className="flash flash-success">{flash}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      <form className="panel" onSubmit={handleSave}>
        {meta.render(value, setValue)}

        <div className="form-actions" style={{ marginTop: 18 }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
          </button>
          <span className="muted small">এই বিভাগটি আলাদাভাবে সংরক্ষিত হয়।</span>
        </div>
      </form>
    </>
  )
}
