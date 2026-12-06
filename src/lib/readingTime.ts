const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBnNumber(value: number) {
  return String(value)
    .split('')
    .map((digit) => (/\d/.test(digit) ? BN_DIGITS[Number(digit)] : digit))
    .join('')
}

/**
 * Rough reading-time estimate for Bangla article HTML.
 * 170 words/minute is a comfortable pace for long-form Bangla news.
 */
export function estimateReadingMinutes(html: string) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) return 1

  const words = text.split(' ').filter(Boolean).length
  return Math.max(1, Math.ceil(words / 170))
}
