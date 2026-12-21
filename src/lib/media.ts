/**
 * Media URL resolution for the Next.js site.
 *
 * The backend stores uploaded files as portable paths (`/uploads/YYYY/MM/…`)
 * and never hardcodes a host. We resolve those against the configured backend
 * base URL (`CMS_API_URL`), while site-local assets (`/media/…`) stay relative.
 * Legacy absolute URLs pointing at the API/local uploads are also normalised.
 */
const CMS_API_RAW = (process.env.CMS_API_URL || '').trim()

function apiOrigin(api: string): string {
  if (!api) return ''
  try {
    return new URL(api).origin
  } catch {
    return api.replace(/\/+$/, '').replace(/\/api$/, '')
  }
}

export const CMS_ORIGIN = apiOrigin(CMS_API_RAW)

/** Returns the `/uploads/...` suffix when `url` points at our backend uploads. */
function uploadPath(url: string): string | null {
  const idx = url.indexOf('/uploads/')
  if (idx === 0) return url
  if (idx < 0 || !/^https?:\/\//i.test(url)) return null

  const host = url.slice(0, idx).replace(/^https?:\/\//i, '')
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
  const isConfiguredApi =
    CMS_ORIGIN !== '' && (url === CMS_ORIGIN || url.startsWith(CMS_ORIGIN + '/'))
  if (isLocal || isConfiguredApi) return url.slice(idx)
  return null
}

export function resolveMediaUrl(value: string): string {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const suffix = uploadPath(raw)
  if (suffix) return CMS_ORIGIN ? `${CMS_ORIGIN}${suffix}` : suffix
  return raw
}

/** Resolve `src`/`href` upload paths inside HTML (article content, ad code …). */
export function resolveHtmlMedia(html: string): string {
  const source = String(html ?? '')
  if (!source) return ''
  return source.replace(
    /(src|href|poster)=(["'])([^"']+)\2/gi,
    (whole, attr: string, quote: string, url: string) => {
      const resolved = resolveMediaUrl(url)
      return resolved !== url ? `${attr}=${quote}${resolved}${quote}` : whole
    }
  )
}

/** Recursively resolve uploaded media paths in a settings document. */
export function normalizeSettingsMedia<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeSettingsMedia(item)) as unknown as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = normalizeSettingsMedia(item)
    }
    return out as T
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('<')) return resolveHtmlMedia(value) as unknown as T
    return resolveMediaUrl(value) as unknown as T
  }
  return value
}
