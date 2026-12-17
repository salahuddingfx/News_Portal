import type { Metadata } from 'next'
import { AdBanner } from '@/components/home/AdBanner'
import { FeaturedBar } from '@/components/home/FeaturedBar'
import { MobileLead } from '@/components/home/MobileLead'
import { TopNews } from '@/components/home/TopNews'
import { LocationNewsFinder } from '@/components/home/LocationNewsFinder'
import { NationalSection } from '@/components/home/NationalSection'
import { PoliticsSection } from '@/components/home/PoliticsSection'
import { CountrySection } from '@/components/home/CountrySection'
import { VideoSection } from '@/components/home/VideoSection'
import type { HomeStory } from '@/lib/homeData'
import { getCategoryStories, getLatestStories } from '@/lib/wp'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

/** Grow `base` to `target` items using `source`, keeping ids unique. */
function fillStories(base: HomeStory[] | null, source: HomeStory[], target: number): HomeStory[] {
  const out: HomeStory[] = base && base.length ? [...base] : []
  for (const story of source) {
    if (out.length >= target) break
    if (!out.some((item) => item.id === story.id)) out.push(story)
  }
  let index = 0
  while (out.length < target && index < source.length) out.push(source[index++])
  return out.length ? out : source.slice(0, target)
}

export default async function HomePage() {
  const [latest, coxStories] = await Promise.all([
    getLatestStories(30),
    getCategoryStories(['কক্সবাজার'], 9),
  ])

  const lead = latest.slice(0, 10)
  const ticker = latest.slice(0, 7)
  const national = fillStories(coxStories, latest, 9)
  const latestExtra = fillStories(latest.slice(10, 14), latest, 4)
  const more = fillStories(latest.slice(14, 22), latest, 8)
  const popular = [...national.slice(0, 3), ...latestExtra.slice(0, 3)]

  return (
    <div className="flex flex-col">
      <AdBanner />
      <MobileLead stories={lead} />
      <FeaturedBar stories={ticker} />
      <TopNews stories={lead} />
      <LocationNewsFinder />
      <NationalSection stories={national} />
      <PoliticsSection stories={latestExtra} />
      <CountrySection stories={more} popularStories={popular} />
      <VideoSection />
    </div>
  )
}
