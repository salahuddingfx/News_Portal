import { ARTICLE_DATA, type ArticleDetail } from './articleData'
import { ALL_HOME_STORIES } from './homeData'
import { getDistrictLocation, getDivisionLocation } from './locationData'

export interface LocationQuery {
  division?: string
  district?: string
  upazila?: string
}

export interface LocationNewsResult {
  id: string
  title: string
  subtitle: string
  image: string
  time: string
  category: string
}

/**
 * Bengali spellings in the imported articles occasionally use য়/ড়/ঢ়
 * and the nukta mark. Normalising both sides keeps a selected upazila
 * matching every spelling variant without changing the visible text.
 */
export function normalizeBangla(value: string) {
  return value
    .replace(/\u09bc/g, '')
    .replace(/\u09df/g, '\u09af')
    .replace(/\u09dc/g, '\u09a1')
    .replace(/\u09dd/g, '\u09a2')
    .replace(/ঁ/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function getLocationTerms(query: LocationQuery) {
  const upazila = query.upazila?.trim() || ''
  const district = query.district?.trim() || ''
  const division = query.division?.trim() || ''

  if (upazila) {
    return [upazila]
  }

  if (district) {
    const upazilas = getDistrictLocation(division, district)?.upazilas || []
    return [district, ...upazilas]
  }

  if (division) {
    const districts = getDivisionLocation(division)?.districts.map((item) => item.name) || []
    return [division, ...districts]
  }

  return []
}

export function formatLocationLabel(query: LocationQuery) {
  const upazila = query.upazila?.trim() || ''
  const district = query.district?.trim() || ''
  const division = query.division?.trim() || ''

  if (upazila) return `${upazila} উপজেলা, ${district} জেলা`
  if (district) return `${district} জেলা`
  if (division) return `${division} বিভাগ`
  return 'সব এলাকা'
}

export function searchByLocation(
  query: LocationQuery,
  limit = 60,
  articles: ArticleDetail[] = Object.values(ARTICLE_DATA)
): LocationNewsResult[] {
  const terms = getLocationTerms(query).map(normalizeBangla).filter(Boolean)
  if (!terms.length) return []

  type Candidate = { result: LocationNewsResult; score: number; order: number }
  const candidates: Candidate[] = []
  const seen = new Set<string>()

  /**
   * Location matching uses article metadata, not the full body. Directory
   * articles such as “চট্টগ্রাম বিভাগ — ১১ জেলা” mention many place names
   * inside their body, so body matching would fill every locality with
   * unrelated list pages.
   */
  const scoreFor = (values: Array<string | undefined>, order: number, result: LocationNewsResult) => {
    let score = 0
    const title = normalizeBangla(result.title)
    const subtitle = normalizeBangla(result.subtitle)
    const category = normalizeBangla(result.category)
    const extra = normalizeBangla(values.filter(Boolean).join(' '))

    for (const term of terms) {
      if (title.includes(term)) score += 100
      if (category.includes(term)) score += 60
      if (subtitle.includes(term)) score += 30
      if (extra.includes(term)) score += 15
    }

    if (score > 0) candidates.push({ result, score, order })
  }

  articles.forEach((article, index) => {
    seen.add(article.id)
    const result: LocationNewsResult = {
      id: article.id,
      title: article.title,
      subtitle: article.subtitle,
      image: article.image,
      time: article.published,
      category: article.category,
    }
    scoreFor([article.categorySlug, article.tags.join(' ')], index, result)
  })

  ALL_HOME_STORIES.forEach((story, index) => {
    if (seen.has(story.id)) return
    seen.add(story.id)
    const result: LocationNewsResult = {
      id: story.id,
      title: story.title,
      subtitle: story.subtitle,
      image: story.image,
      time: story.time,
      category: story.category,
    }
    scoreFor([], articles.length + index, result)
  })

  return candidates
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((candidate) => candidate.result)
}
