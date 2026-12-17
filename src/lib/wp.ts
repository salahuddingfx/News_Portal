import { ARTICLE_DATA, type ArticleDetail } from './articleData'
import { ALL_HOME_STORIES, type HomeStory } from './homeData'
import { NOTIFICATIONS, type NotificationItem } from './notificationData'

/**
 * WordPress REST API client — WordPress is the CMS, this site is the frontend.
 * Every fetch is cached with `revalidate` (5 min for posts, 1 h for categories)
 * and falls back to the local static data files when the API is unreachable,
 * so the site keeps working even if the WP server is down.
 *
 * Override the endpoint with the WP_API_URL env var if the domain changes.
 */
const WP_API = (process.env.WP_API_URL || 'https://focuscoxsbazar.com/wp-json/wp/v2').replace(
  /\/+$/,
  ''
)

/**
 * Posts that were deleted from this site but still exist in WordPress
 * (division/district directories, PPP/government lists, placeholder posts).
 * Remove ids here once they are trashed in the WP admin.
 */
const EXCLUDED_POST_IDS = new Set([
  1, 184, 196, 203, 205, 208, 210, 212, 214, 216, 223, 225, 227, 229, 231, 233, 243, 245,
  247, 249, 251, 254, 257, 260, 263,
])

interface WpTerm {
  id: number
  name: string
  slug: string
  taxonomy?: string
}

interface WpPost {
  id: number
  date: string
  slug?: string
  link?: string
  title: { rendered: string }
  excerpt?: { rendered: string }
  content?: { rendered: string }
  _embedded?: {
    author?: Array<{ name?: string }>
    'wp:featuredmedia'?: Array<{ source_url?: string; alt_text?: string }>
    'wp:term'?: WpTerm[][]
  }
}

const LIST_FIELDS =
  'id,date,slug,link,title,excerpt,categories,tags,featured_media,_links,_embedded'
const DETAIL_FIELDS = `${LIST_FIELDS},content`
const EMBED = 'wp:featuredmedia,wp:term,author'
/** Used when a WordPress post has no featured image. */
const FALLBACK_IMAGE = '/media/focus/focus-og.png'

async function wpFetch<T>(
  path: string,
  params: Record<string, string | number | undefined>,
  revalidate = 300
): Promise<T | null> {
  try {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') query.set(key, String(value))
    }
    const res = await fetch(`${WP_API}${path}?${query.toString()}`, { next: { revalidate } })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

/* ------------------------------ text helpers ------------------------------ */

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

function toBnDigits(value: string) {
  return value.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)])
}

function decodeEntities(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&hellip;/g, '…')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&lsquo;|&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
}

function stripHtml(value: string) {
  return decodeEntities(String(value || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function bnDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function bnClock(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const hours = date.getHours()
  const minutes = date.getMinutes()
  const period = hours < 12 ? 'এএম' : 'পিএম'
  const hour12 = hours % 12 || 12
  return `${toBnDigits(String(hour12))}:${toBnDigits(String(minutes).padStart(2, '0'))} ${period}`
}

function bnRelative(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const minutes = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60_000))
  if (minutes < 60) return `${toBnDigits(String(minutes))} মিনিট আগে`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${toBnDigits(String(hours))} ঘণ্টা আগে`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${toBnDigits(String(days))} দিন আগে`
  return bnDate(iso)
}

/** Same normalisation as locationNews so য়/ড়/ঢ়/nukta variants still match. */
function normalizeTerm(value: string) {
  return value
    .replace(/\u09bc/g, '')
    .replace(/\u09df/g, '\u09af')
    .replace(/\u09dc/g, '\u09a1')
    .replace(/\u09dd/g, '\u09a2')
    .replace(/ঁ/g, '')
    .replace(/[,।]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/* ------------------------------ mappers ------------------------------ */

function postTerms(post: WpPost): WpTerm[] {
  return (post._embedded?.['wp:term'] || []).flat()
}

function featuredImage(post: WpPost) {
  return post._embedded?.['wp:featuredmedia']?.[0]?.source_url || ''
}

function toStory(post: WpPost): HomeStory {
  const category = postTerms(post).find((term) => term.taxonomy === 'category')
  return {
    id: String(post.id),
    title: stripHtml(post.title.rendered),
    subtitle: stripHtml(post.excerpt?.rendered || ''),
    image: featuredImage(post) || FALLBACK_IMAGE,
    time: bnRelative(post.date),
    category: category?.name || '',
    categorySlug: safeDecode(category?.slug || ''),
    live: false,
    video: false,
  }
}

function toArticle(post: WpPost): ArticleDetail {
  const terms = postTerms(post)
  const category = terms.find((term) => term.taxonomy === 'category')
  const tags = terms.filter((term) => term.taxonomy === 'post_tag').map((term) => term.name)
  const title = stripHtml(post.title.rendered)
  return {
    id: String(post.id),
    title,
    subtitle: stripHtml(post.excerpt?.rendered || ''),
    image: featuredImage(post) || FALLBACK_IMAGE,
    alt: post._embedded?.['wp:featuredmedia']?.[0]?.alt_text || title,
    published: [bnDate(post.date), bnClock(post.date)].filter(Boolean).join(', '),
    author: post._embedded?.author?.[0]?.name || 'ফোকাস প্রতিবেদক',
    authorUrl: '',
    body: post.content?.rendered || '',
    caption: '',
    tags,
    category: category?.name || '',
    categorySlug: safeDecode(category?.slug || ''),
    canonicalUrl: post.link || '',
  }
}

function visible(posts: WpPost[] | null) {
  return (posts || []).filter((post) => !EXCLUDED_POST_IDS.has(post.id))
}

/* ------------------------------ public API ------------------------------ */

/** Latest posts site-wide (newest first). Falls back to ALL_HOME_STORIES. */
export async function getLatestStories(limit = 30): Promise<HomeStory[]> {
  const posts = await wpFetch<WpPost[]>('/posts', {
    _fields: LIST_FIELDS,
    _embed: EMBED,
    per_page: limit,
    orderby: 'date',
    order: 'desc',
  })
  const stories = visible(posts).map(toStory)
  return stories.length ? stories : ALL_HOME_STORIES
}

/**
 * Posts of a WordPress category, matched by category name and/or slug
 * (candidates cover both — e.g. "চট্টগ্রাম" resolves via slug "পার্বত্য-চট্টগ্রাম").
 * Returns null when nothing matches so callers can use their own fallback.
 */
export async function getCategoryStories(
  candidates: string[],
  limit = 10
): Promise<HomeStory[] | null> {
  const wanted = new Set(candidates.map(normalizeTerm).filter(Boolean))
  if (!wanted.size) return null

  const categories = await wpFetch<Array<{ id: number; name: string; slug: string }>>(
    '/categories',
    { per_page: 100, _fields: 'id,name,slug' },
    3600
  )
  const ids = (categories || [])
    .filter(
      (category) =>
        wanted.has(normalizeTerm(category.name)) ||
        wanted.has(normalizeTerm(safeDecode(category.slug)))
    )
    .map((category) => category.id)
  if (!ids.length) return null

  const posts = await wpFetch<WpPost[]>('/posts', {
    _fields: LIST_FIELDS,
    _embed: EMBED,
    per_page: limit,
    categories: ids.join(','),
    orderby: 'date',
    order: 'desc',
  })
  const stories = visible(posts).map(toStory)
  return stories.length ? stories : null
}

/** Single article from WordPress; falls back to ARTICLE_DATA when unreachable. */
export async function getArticleDetail(id: string): Promise<ArticleDetail | null> {
  const numericId = Number(id)
  if (!Number.isFinite(numericId) || EXCLUDED_POST_IDS.has(numericId)) return null
  const post = await wpFetch<WpPost>(`/posts/${numericId}`, {
    _fields: DETAIL_FIELDS,
    _embed: EMBED,
  })
  if (post && post.id) return toArticle(post)
  return ARTICLE_DATA[id] || null
}

/** Full corpus for search/location (up to `limit`, max 3 × 100 posts). */
export async function getAllArticles(limit = 100): Promise<ArticleDetail[]> {
  const collected: ArticleDetail[] = []
  const seen = new Set<number>()
  const pages = Math.max(1, Math.min(3, Math.ceil(limit / 100)))

  for (let page = 1; page <= pages; page++) {
    const posts = await wpFetch<WpPost[]>('/posts', {
      _fields: DETAIL_FIELDS,
      _embed: EMBED,
      per_page: 100,
      page,
      orderby: 'date',
      order: 'desc',
    })
    if (!posts || !posts.length) break
    for (const post of posts) {
      if (EXCLUDED_POST_IDS.has(post.id) || seen.has(post.id)) continue
      seen.add(post.id)
      collected.push(toArticle(post))
    }
    if (posts.length < 100) break
  }

  return collected.length ? collected : Object.values(ARTICLE_DATA)
}

/** Latest headlines for the header ticker / notification bell. */
export async function getHeadlines(limit = 5): Promise<NotificationItem[]> {
  const posts = await wpFetch<WpPost[]>('/posts', {
    _fields: LIST_FIELDS,
    _embed: EMBED,
    per_page: limit,
    orderby: 'date',
    order: 'desc',
  })
  const items = visible(posts).map((post) => ({
    id: String(post.id),
    title: stripHtml(post.title.rendered),
    image: featuredImage(post),
    time: bnRelative(post.date),
  }))
  return items.length ? items : NOTIFICATIONS
}
