import type { AdSlot as AdSlotData } from '@/lib/cmsSettings'

/**
 * Renders one CMS-managed ad slot:
 *   1. enabled + HTML  → the raw ad code (AdSense etc.) is injected as-is
 *   2. enabled + image → linked image creative
 *   3. otherwise        → the dashed "বিজ্ঞাপন" placeholder (original look)
 *
 * Used by both server components (AdBanner, TopNews, search) and client
 * components (ArticleSidebar).
 */
export function AdSlot({
  ad,
  className = '',
  placeholderClassName = '',
  label = 'বিজ্ঞাপন',
}: {
  ad: AdSlotData
  className?: string
  placeholderClassName?: string
  label?: string
}) {
  const placeholder = placeholderClassName || className

  if (ad.enabled && ad.html.trim()) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: ad.html }} />
  }

  if (ad.enabled && ad.image) {
    const img = (
      // Admin-uploaded creatives are plain <img> (arbitrary remote hosts).
      // eslint-disable-next-line @next/next/no-img-element
      <img src={ad.image} alt={label} className="max-h-full max-w-full object-contain" />
    )
    if (ad.href) {
      return (
        <a
          href={ad.href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={`${className} flex items-center justify-center overflow-hidden`}
        >
          {img}
        </a>
      )
    }
    return (
      <div className={`${className} flex items-center justify-center overflow-hidden`}>{img}</div>
    )
  }

  return <div className={placeholder}>{label}</div>
}
