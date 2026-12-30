/**
 * Normalise a user-entered external URL (social links, Facebook page …).
 *
 * The admin panel lets editors type links like `facebook.com/page` or
 * `www.youtube.com/@channel`; browsers treat those as paths relative to the
 * news site unless a scheme is present. This helper trims, keeps safe schemes,
 * and prepends `https://` when the scheme is missing. Unsafe schemes such as
 * `javascript:` are dropped.
 */
export function normalizeExternalUrl(value: unknown): string {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (raw.startsWith('//')) return `https:${raw}`
  if (raw.startsWith('/') || raw.startsWith('#') || /^(mailto:|tel:)/i.test(raw)) return raw
  // Drop other schemes (javascript:, data: …) — only http(s)/mailto/tel are valid.
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return ''
  return `https://${raw}`
}
