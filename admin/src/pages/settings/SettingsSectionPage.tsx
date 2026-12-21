import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { saveSetting } from '../../api'
import { useSettings } from './SettingsLayout'
import {
  AdsSection,
  BrandSection,
  ContactSection,
  FooterSection,
  NavSection,
  TeamSection,
  VideoSection,
  type Bag,
} from './SettingsSections'

export type SectionKey = 'brand' | 'nav' | 'footer' | 'contact' | 'videos' | 'ads' | 'team'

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
}

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[]

export default function SettingsSectionPage({ section }: { section: SectionKey }) {
  const { settings } = useSettings()
  const meta = SECTIONS[section]
  const [value, setValue] = useState<Bag>(() => ((settings[section] as Bag) ?? {}))
  const [flash, setFlash] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSave(event?: FormEvent) {
    event?.preventDefault()
    setBusy(true)
    setError('')
    setFlash('')
    try {
      await saveSetting(section, value)
      setFlash('সংরক্ষণ হয়েছে — সাইটে প্রভাব ফেলতে কয়েক মিনিট লাগবে।')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।')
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
