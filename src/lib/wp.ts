import { ARTICLE_DATA, type ArticleDetail } from './articleData'
import { ALL_HOME_STORIES, type HomeStory } from './homeData'
import { NOTIFICATIONS, type NotificationItem } from './notificationData'
import { resolveHtmlMedia, resolveMediaUrl } from './media'

/**
 * Content source, in priority order:
 *
 *   1. Custom PHP Slim backend  — set CMS_API_URL (e.g. https://api.focuscoxsbazar.com/api).
 *      This is the site's own CMS: admin panel at /admin, REST API at /api/*.
 *   2. WordPress REST API       — legacy source, used when CMS_API_URL is unset/unreachable.
 *   3. Static local data        — final fallback so the site never hard-fails.
 *
 * Every fetch is cached with `revalidate` (5 min for posts, 1 h for categories).
 */
const CMS_API = (process.env.CMS_API_URL || '').replace(/\/+$/, '')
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
const FALLBACK_IMAGE = '/media/focus-og.png'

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

/* --------------------------- custom CMS backend --------------------------- */

/** Shape returned by backend/src/Api.php (see GET /api/posts). */
interface CmsPost {
  id: string
  date: string | null
  title: string
  excerpt: string
  content: string
  image: string
  imageAlt: string
  category: { name: string; slug: string } | null
  tags: string[]
  author: string
  status: string
}

interface CmsList {
  items: CmsPost[]
  total: number
  page: number
  per_page: number
}

/**
 * Fetch from the custom backend. Returns `null` when CMS_API_URL is unset or the
 * request fails, so callers can fall through to WordPress and then static data.
 */
async function cmsFetch<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  revalidate = 300
): Promise<T | null> {
  if (!CMS_API) return null
  try {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') query.set(key, String(value))
    }
    const qs = query.toString()
    const res = await fetch(`${CMS_API}${path}${qs ? `?${qs}` : ''}`, { next: { revalidate } })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

function cmsVisible(posts: CmsPost[]) {
  return posts.filter((post) => !EXCLUDED_POST_IDS.has(Number(post.id)))
}

function cmsToStory(post: CmsPost): HomeStory {
  return {
    id: post.id,
    title: stripHtml(post.title),
    subtitle: stripHtml(post.excerpt),
    image: resolveMediaUrl(post.image) || FALLBACK_IMAGE,
    time: post.date ? bnRelative(post.date) : '',
    category: post.category?.name || '',
    categorySlug: safeDecode(post.category?.slug || ''),
    live: false,
    video: false,
  }
}

function cmsToArticle(post: CmsPost): ArticleDetail {
  const title = stripHtml(post.title)
  return {
    id: post.id,
    title,
    subtitle: stripHtml(post.excerpt),
    image: resolveMediaUrl(post.image) || FALLBACK_IMAGE,
    alt: post.imageAlt || title,
    published: post.date ? [bnDate(post.date), bnClock(post.date)].filter(Boolean).join(', ') : '',
    author: post.author || 'ফোকাস প্রতিবেদক',
    authorUrl: '',
    body: resolveHtmlMedia(post.content),
    caption: '',
    tags: post.tags || [],
    category: post.category?.name || '',
    categorySlug: safeDecode(post.category?.slug || ''),
    canonicalUrl: '',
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
      timeZone: 'Asia/Dhaka',
    })
  } catch {
    return ''
  }
}

function bnClock(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Dhaka',
  }).formatToParts(date)
  const hours = Number(parts.find((p) => p.type === 'hour')?.value ?? 0)
  const minutes = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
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
  const cms = await cmsFetch<CmsList>('/posts', { per_page: limit })
  if (cms) {
    const stories = cmsVisible(cms.items).map(cmsToStory)
    if (stories.length) return stories
  }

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
 * Posts of a category, matched by category name and/or slug
 * (candidates cover both — e.g. "চট্টগ্রাম" resolves via slug "পার্বত্য-চট্টগ্রাম").
 * Returns null when nothing matches so callers can use their own fallback.
 */
export async function getCategoryStories(
  candidates: string[],
  limit = 10
): Promise<HomeStory[] | null> {
  const wanted = new Set(candidates.map(normalizeTerm).filter(Boolean))
  if (!wanted.size) return null

  const cms = await cmsFetch<CmsList>('/posts', {
    category: candidates.join(','),
    per_page: limit,
  })
  if (cms) {
    const stories = cmsVisible(cms.items).map(cmsToStory)
    return stories.length ? stories : null
  }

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

/**
 * Posts carrying any of the given tags (exact tag match, case-insensitive).
 * Returns null when nothing matches so callers can use their own fallback.
 */
export async function getTagStories(
  candidates: string[],
  limit = 10
): Promise<HomeStory[] | null> {
  const raw = candidates.map((value) => value.trim()).filter(Boolean)
  const wanted = candidates.map(normalizeTerm).filter(Boolean)
  if (!raw.length) return null

  const cms = await cmsFetch<CmsList>('/posts', {
    tag: raw.join(','),
    per_page: limit,
  })
  if (cms) {
    const stories = cmsVisible(cms.items).map(cmsToStory)
    return stories.length ? stories : null
  }

  const tags = await wpFetch<Array<{ id: number; name: string; slug: string }>>(
    '/tags',
    { per_page: 100, _fields: 'id,name,slug' },
    3600
  )
  const ids = (tags || [])
    .filter(
      (tag) =>
        wanted.includes(normalizeTerm(tag.name)) || wanted.includes(normalizeTerm(safeDecode(tag.slug)))
    )
    .map((tag) => tag.id)
  if (!ids.length) return null

  const posts = await wpFetch<WpPost[]>('/posts', {
    _fields: LIST_FIELDS,
    _embed: EMBED,
    per_page: limit,
    tags: ids.join(','),
    orderby: 'date',
    order: 'desc',
  })
  const stories = visible(posts).map(toStory)
  return stories.length ? stories : null
}

/** Single article from the CMS; falls back to ARTICLE_DATA when unreachable. */
export async function getArticleDetail(id: string): Promise<ArticleDetail | null> {
  const numericId = Number(id)
  if (!Number.isFinite(numericId) || EXCLUDED_POST_IDS.has(numericId)) return null

  if (CMS_API) {
    try {
      const res = await fetch(`${CMS_API}/posts/${numericId}`, { next: { revalidate: 300 } })
      if (res.status === 404) return null // CMS is source of truth: post really is gone
      if (res.ok) {
        const post = (await res.json()) as CmsPost
        if (post && post.id) return cmsToArticle(post)
      }
    } catch {
      // unreachable — fall through to WordPress / static
    }
  }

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
  const seen = new Set<string>()
  const pages = Math.max(1, Math.min(3, Math.ceil(limit / 100)))

  if (CMS_API) {
    let cmsOk = false
    for (let page = 1; page <= pages; page++) {
      const batch = await cmsFetch<CmsList>('/posts', { per_page: 100, page })
      if (!batch) break
      cmsOk = true
      for (const post of batch.items) {
        if (EXCLUDED_POST_IDS.has(Number(post.id)) || seen.has(post.id)) continue
        seen.add(post.id)
        collected.push(cmsToArticle(post))
      }
      if (batch.items.length < 100) break
    }
    if (cmsOk && collected.length) return collected
    collected.length = 0
    seen.clear()
  }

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
      if (EXCLUDED_POST_IDS.has(post.id) || seen.has(String(post.id))) continue
      seen.add(String(post.id))
      collected.push(toArticle(post))
    }
    if (posts.length < 100) break
  }

  return collected.length ? collected : Object.values(ARTICLE_DATA)
}

/** Latest headlines for the header ticker / notification bell. */
export async function getHeadlines(limit = 5): Promise<NotificationItem[]> {
  const cms = await cmsFetch<{ items: Array<{ id: string; title: string; image: string; time: string }> }>(
    '/headlines',
    { limit }
  )
  if (cms?.items?.length) {
    return cms.items
      .filter((item) => !EXCLUDED_POST_IDS.has(Number(item.id)))
      .map((item) => ({
        id: item.id,
        title: stripHtml(item.title),
        image: resolveMediaUrl(item.image),
        time: item.time ? bnRelative(item.time) : '',
      }))
  }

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
