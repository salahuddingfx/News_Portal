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

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <AdBanner />
      <MobileLead />
      <FeaturedBar />
      <TopNews />
      <LocationNewsFinder />
      <NationalSection />
      <PoliticsSection />
      <CountrySection />
      <VideoSection />
    </div>
  )
}
