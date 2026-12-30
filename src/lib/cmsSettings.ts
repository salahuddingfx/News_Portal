/**
 * Site settings managed from the React admin panel (brand, navbar, footer,
 * contact, videos, ads, team …).
 *
 * The Next.js site reads them from the custom backend (`GET /api/settings`)
 * and merges them over the static defaults in this folder, so any missing
 * key simply falls back to the old hardcoded data — the site never breaks.
 *
 * Server components/pages call `getSiteSettings()`; client components read
 * the merged result through `useSiteSettings()` (SettingsProvider).
 */
import { FOOTER_DATA, NAV_CATEGORIES, NAV_MORE } from './data'
import {
  SITE_CAREER_EMAIL,
  SITE_EDITOR,
  SITE_EMAIL,
  SITE_FACEBOOK,
  SITE_NAME,
  SITE_NAME_BN,
  SITE_TAGLINE,
} from './site'
import { TEAM_GROUPS, type TeamGroup } from './teamData'
import { VIDEO_DATA, YOUTUBE_CHANNEL_URL } from './videoData'
import { normalizeSettingsMedia } from './media'
import { normalizeExternalUrl } from './url'

/* --------------------------------- types --------------------------------- */

export interface NavCategory {
  name: string
  slug: string
  href: string
  subcategories: string[]
  enabled?: boolean
}

export interface NavMoreItem {
  name: string
  href: string
  enabled?: boolean
}

export interface BrandSettings {
  logoLight: string
  logoDark: string
  siteName: string
  siteNameBn: string
  tagline: string
  editor: string
  email: string
  careerEmail: string
  facebook: string
}

export interface ContactSettings {
  address: string
  phone: string
  email: string
  careerEmail: string
  facebook: string
}

export interface AdSlot {
  enabled: boolean
  html: string
  image: string
  href: string
}

export type AdSlotKey = 'banner' | 'homeInline' | 'articleSidebar' | 'sidebarBottom'

export interface FooterEditor {
  name: string
  value: string
}

export interface FooterLink {
  name: string
  href: string
  enabled?: boolean
}

export interface SocialLink {
  name: string
  href: string
  icon: string
  enabled?: boolean
}

export interface VideoItem {
  id: string
  title: string
}

export interface AboutSettings {
  heading: string
  paragraphs: string
  tagline: string
}

export interface CareerOpening {
  title: string
  type: string
  location: string
  deadline: string
  description: string
  requirements: string
}

export interface CareerSettings {
  heroTitle: string
  heading: string
  intro: string
  openingsTitle: string
  emptyOpenings: string
  applyEmail: string
  note: string
  openings: CareerOpening[]
}

/** Raw shape as stored by the admin panel (every section optional). */
export interface SiteSettings {
  brand?: Partial<BrandSettings>
  nav?: { categories?: NavCategory[]; more?: NavMoreItem[] }
  footer?: { editors?: FooterEditor[]; importantLinks?: FooterLink[]; social?: SocialLink[] }
  contact?: Partial<ContactSettings>
  videos?: { channelUrl?: string; items?: VideoItem[] }
  ads?: Partial<Record<AdSlotKey, Partial<AdSlot>>>
  team?: { groups?: TeamGroup[] }
  about?: Partial<AboutSettings>
  career?: Partial<CareerSettings>
}

/** Settings merged over the static defaults — what components consume. */
export interface MergedSettings {
  brand: BrandSettings
  navCategories: NavCategory[] // enabled only, in order
  navMore: NavMoreItem[] // enabled only
  editors: FooterEditor[]
  importantLinks: FooterLink[] // enabled only
  social: SocialLink[] // enabled only
  contact: ContactSettings
  videos: { channelUrl: string; items: VideoItem[] }
  ads: Record<AdSlotKey, AdSlot>
  team: TeamGroup[]
  about: AboutSettings
  career: CareerSettings
}

/* -------------------------------- helpers -------------------------------- */

const EMPTY_AD: AdSlot = { enabled: false, html: '', image: '', href: '' }

export const DEFAULT_ABOUT: AboutSettings = {
  heading: 'আমাদের সম্পর্কে',
  paragraphs:
    "ফোকাস কক্সবাজার (focuscoxsbazar.com) একটি জনপ্রিয় বাংলা অনলাইন নিউজ পোর্টাল। নির্ভীক, অনুসন্ধানী, তথ্যনির্ভর ও স্বাধীন সাংবাদিকতার অঙ্গীকার নিয়ে যাত্রা শুরু করেছে এই অনলাইন সংবাদমাধ্যম।\n\nআধুনিক প্রযুক্তির সর্বোচ্চ ব্যবহার করে ১০ মে ২০২৬ থেকে focuscoxsbazar.com দেশ-বিদেশের সর্বশেষ ও তাৎক্ষণিক সংবাদ পাঠকদের কাছে পৌঁছে দেওয়ার কাজ করে যাচ্ছে।\n\nএই নিউজ পোর্টালে থাকছে সর্বশেষ ও ব্রেকিং নিউজ, দেশ-বিদেশ, রাজনীতি, অর্থনীতি, বিনোদন, লাইফস্টাইল, বিশেষ প্রতিবেদন, সংস্কৃতি, শিক্ষা, তথ্যপ্রযুক্তি, স্বাস্থ্য, খেলাধুলা, কলাম ও ফিচারসহ বিভিন্ন বিষয়ের সংবাদ ও তথ্য।\n\nদেশের উদ্যমী ও তরুণ সাংবাদিকদের সমন্বয়ে গড়ে উঠেছে focuscoxsbazar.com News-এর দক্ষ ও মেধাবী সংবাদকর্মী দল। বস্তুনিষ্ঠ ও তথ্যভিত্তিক সংবাদ পরিবেশনের মাধ্যমে পাঠকদের কাছে সত্য ও গুরুত্বপূর্ণ তথ্য দ্রুত পৌঁছে দেওয়াই আমাদের লক্ষ্য।\n\nদেশের সীমানা পেরিয়ে বিশ্বের বিভিন্ন প্রান্তে ছড়িয়ে থাকা বাংলা ভাষাভাষী মানুষের সঙ্গে একটি তথ্যের সেতুবন্ধন তৈরি এবং অনলাইন সাংবাদিকতায় নতুন মাত্রা যোগ করার প্রত্যয়ে এগিয়ে যাচ্ছে focuscoxsbazar.com।\n\nতথ্যনির্ভর সংবাদ ও বস্তুনিষ্ঠ সাংবাদিকতার নির্ভরযোগ্য ঠিকানা—focuscoxsbazar.com।",
  tagline: 'The Home of Meaningful News.',
}

export const DEFAULT_CAREER: CareerSettings = {
  heroTitle: 'ক্যারিয়ার',
  heading: 'সাফল্যের সহযাত্রী হতে চাইলে',
  intro:
    "কক্সবাজারের নির্ভরযোগ্য গণমাধ্যম The Focus Cox's Bazar। প্রতিশ্রুতিশীল, উদ্যমী ও সৃজনশীল তরুণরাই আমাদের শক্তি। সর্বোচ্চ পেশাদারিত্ব বজায় রেখে বস্তুনিষ্ঠ সংবাদ প্রকাশই আমাদের লক্ষ্য।\n\nসংবাদিকতায় ক্যারিয়ার গঠনে পরিশ্রম, মেধা ও সততার কোনো বিকল্প নেই। তেমনই একদল তরুণ সাংবাদিক নিয়ে The Focus Cox's Bazar কক্সবাজার ও দেশ-বিদেশের সংবাদ নিয়ে সাফল্যের সাথে এগিয়ে যাচ্ছে। চমৎকার কাজের পরিবেশ ও পেশাদারিত্ব বিবেচনায় কক্সবাজারের শীর্ষস্থানীয় অনলাইন গণমাধ্যমে পরিণত হয়েছে The Focus Cox's Bazar।\n\nপ্রতিভার বিকাশ সাধন ও চর্চার সুযোগ সৃষ্টির দায়িত্ব আমাদের। সিদ্ধান্ত আপনার। The Focus Cox's Bazar-এর সাফল্যের সঙ্গী হয়ে যারা অনেক দূর যেতে চান তারা যোগাযোগ করতে পারেন।",
  openingsTitle: 'বর্তমান নিয়োগ বিজ্ঞপ্তি',
  emptyOpenings: 'বর্তমানে কোনো পদ খালি নেই। ভবিষ্যতে নতুন সুযোগ এলে এখানে জানানো হবে।',
  applyEmail: '',
  note: '',
  openings: [],
}

export function mergeSettings(raw?: SiteSettings | null): MergedSettings {
  const s: SiteSettings = raw ?? {}

  // Social icons are the single source of truth for social links: normalise
  // user-entered URLs (prepend https:// when missing) and drop empty/unsafe
  // ones so no dead links render. The Facebook entry also drives the footer
  // contact link, the contact page and the article follow button.
  const rawSocial: SocialLink[] = s.footer?.social ?? FOOTER_DATA.social
  const socialLinks: SocialLink[] = rawSocial
    .filter((x) => x.enabled !== false)
    .map((x) => ({ ...x, href: normalizeExternalUrl(x.href) }))
    .filter((x) => x.href !== '')
  const socialFacebook =
    socialLinks.find((x) => x.icon === 'facebook' || /facebook/i.test(x.name || ''))?.href || ''
  const brandFacebook =
    socialFacebook || normalizeExternalUrl(s.brand?.facebook) || normalizeExternalUrl(SITE_FACEBOOK)
  const contactFacebook =
    socialFacebook ||
    normalizeExternalUrl(s.contact?.facebook) ||
    normalizeExternalUrl(FOOTER_DATA.contact.facebook)

  const brand: BrandSettings = {
    logoLight: '/media/logoLight.png',
    logoDark: '/media/logoDark.png',
    siteName: SITE_NAME,
    siteNameBn: SITE_NAME_BN,
    tagline: SITE_TAGLINE,
    editor: SITE_EDITOR,
    email: SITE_EMAIL,
    careerEmail: SITE_CAREER_EMAIL,
    ...s.brand,
    facebook: brandFacebook,
  }

  const contact: ContactSettings = {
    address: FOOTER_DATA.contact.address,
    phone: FOOTER_DATA.contact.phone,
    email: FOOTER_DATA.contact.email,
    careerEmail: SITE_CAREER_EMAIL,
    ...s.contact,
    facebook: contactFacebook,
  }

  const ads: Record<AdSlotKey, AdSlot> = {
    banner: { ...EMPTY_AD, ...s.ads?.banner },
    homeInline: { ...EMPTY_AD, ...s.ads?.homeInline },
    articleSidebar: { ...EMPTY_AD, ...s.ads?.articleSidebar },
    sidebarBottom: { ...EMPTY_AD, ...s.ads?.sidebarBottom },
  }

  const navCategories: NavCategory[] = s.nav?.categories ?? NAV_CATEGORIES
  const navMore: NavMoreItem[] = s.nav?.more ?? NAV_MORE
  const importantLinks: FooterLink[] = s.footer?.importantLinks ?? FOOTER_DATA.importantLinks

  return {
    brand,
    navCategories: navCategories.filter((c) => c.enabled !== false),
    navMore: navMore.filter((i) => i.enabled !== false),
    editors: s.footer?.editors ?? FOOTER_DATA.editors,
    importantLinks: importantLinks.filter((l) => l.enabled !== false),
    social: socialLinks,
    contact,
    videos: {
      channelUrl: s.videos?.channelUrl ?? YOUTUBE_CHANNEL_URL,
      items: s.videos?.items ?? VIDEO_DATA,
    },
    ads,
    team: s.team?.groups ?? TEAM_GROUPS,
    about: {
      ...DEFAULT_ABOUT,
      ...s.about,
    },
    career: {
      ...DEFAULT_CAREER,
      ...s.career,
      openings: Array.isArray(s.career?.openings) ? (s.career?.openings as CareerOpening[]) : DEFAULT_CAREER.openings,
    },
  }
}

/* ------------------------------- server fetch ----------------------------- */

const CMS_API = (process.env.CMS_API_URL || '').replace(/\/+$/, '')

/**
 * Fetch the raw settings from the custom backend (server components only).
 * Returns `{}` when `CMS_API_URL` is unset, the API is down, or the request
 * fails — mergeSettings() then falls back to the static data.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  if (!CMS_API) return {}
  try {
    const res = await fetch(`${CMS_API}/settings`, { next: { revalidate: 120 } })
    if (!res.ok) return {}
    const data = (await res.json()) as SiteSettings
    // Upload paths are stored relative (`/uploads/…`); resolve them against
    // the backend base URL so the same data works on localhost and production.
    return normalizeSettingsMedia(data)
  } catch {
    return {}
  }
}
