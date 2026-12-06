import type { Metadata } from 'next'
import { AdBanner } from '@/components/home/AdBanner'
import { FeaturedBar } from '@/components/home/FeaturedBar'
import { TopNews } from '@/components/home/TopNews'
import { NationalSection } from '@/components/home/NationalSection'
import { PoliticsSection } from '@/components/home/PoliticsSection'
import { CountrySection } from '@/components/home/CountrySection'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <AdBanner />
      <FeaturedBar />
      <TopNews />
      <NationalSection />
      <PoliticsSection />
      <CountrySection />
    </div>
  )
}
