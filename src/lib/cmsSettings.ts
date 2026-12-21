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

/** Raw shape as stored by the admin panel (every section optional). */
export interface SiteSettings {
  brand?: Partial<BrandSettings>
  nav?: { categories?: NavCategory[]; more?: NavMoreItem[] }
  footer?: { editors?: FooterEditor[]; importantLinks?: FooterLink[]; social?: SocialLink[] }
  contact?: Partial<ContactSettings>
  videos?: { channelUrl?: string; items?: VideoItem[] }
  ads?: Partial<Record<AdSlotKey, Partial<AdSlot>>>
  team?: { groups?: TeamGroup[] }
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
}

/* -------------------------------- helpers -------------------------------- */

const EMPTY_AD: AdSlot = { enabled: false, html: '', image: '', href: '' }

export function mergeSettings(raw?: SiteSettings | null): MergedSettings {
  const s: SiteSettings = raw ?? {}

  const brand: BrandSettings = {
    logoLight: '/media/logoLight.png',
    logoDark: '/media/logoDark.png',
    siteName: SITE_NAME,
    siteNameBn: SITE_NAME_BN,
    tagline: SITE_TAGLINE,
    editor: SITE_EDITOR,
    email: SITE_EMAIL,
    careerEmail: SITE_CAREER_EMAIL,
    facebook: SITE_FACEBOOK,
    ...s.brand,
  }

  const contact: ContactSettings = {
    address: FOOTER_DATA.contact.address,
    phone: FOOTER_DATA.contact.phone,
    email: FOOTER_DATA.contact.email,
    careerEmail: SITE_CAREER_EMAIL,
    facebook: FOOTER_DATA.contact.facebook,
    ...s.contact,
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
  const socialLinks: SocialLink[] = s.footer?.social ?? FOOTER_DATA.social

  return {
    brand,
    navCategories: navCategories.filter((c) => c.enabled !== false),
    navMore: navMore.filter((i) => i.enabled !== false),
    editors: s.footer?.editors ?? FOOTER_DATA.editors,
    importantLinks: importantLinks.filter((l) => l.enabled !== false),
    social: socialLinks.filter((x) => x.enabled !== false),
    contact,
    videos: {
      channelUrl: s.videos?.channelUrl ?? YOUTUBE_CHANNEL_URL,
      items: s.videos?.items ?? VIDEO_DATA,
    },
    ads,
    team: s.team?.groups ?? TEAM_GROUPS,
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
