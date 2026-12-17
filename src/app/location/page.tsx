import type { Metadata } from 'next'
import { DEFAULT_LOCATION } from '@/lib/locationData'
import {
  formatLocationLabel,
  searchByLocation,
  type LocationQuery,
} from '@/lib/locationNews'
import { SITE_NAME } from '@/lib/site'
import { getAllArticles, getLatestStories } from '@/lib/wp'
import { AdBanner } from '@/components/home/AdBanner'
import { LocationNewsFinder } from '@/components/home/LocationNewsFinder'
import { ImageCard, toBn } from '@/components/home/StoryBits'
import { ArticleSidebar } from '@/components/article/ArticleSidebar'

interface LocationPageProps {
  searchParams: {
    division?: string
    district?: string
    upazila?: string
  }
}

function getQuery(searchParams: LocationPageProps['searchParams']): LocationQuery {
  return {
    division: searchParams.division?.trim() || DEFAULT_LOCATION.division,
    district: searchParams.district?.trim() || DEFAULT_LOCATION.district,
    upazila: searchParams.upazila?.trim() || '',
  }
}

export function generateMetadata({ searchParams }: LocationPageProps): Metadata {
  const query = getQuery(searchParams)
  const label = formatLocationLabel(query)
  const title = `${label} | আমার এলাকার খবর | ${SITE_NAME}`
  const description = `${label} এলাকার সর্বশেষ খবর, ছবি ও বিশেষ প্রতিবেদন পড়ুন The Focus Cox's Bazar-এ।`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: SITE_NAME,
      type: 'website',
    },
  }
}

export default async function LocationPage({ searchParams }: LocationPageProps) {
  const query = getQuery(searchParams)
  const [articles, latestAll] = await Promise.all([getAllArticles(), getLatestStories(16)])
  const results = searchByLocation(query, 60, articles)
  const label = formatLocationLabel(query)
  const latest = latestAll.slice(0, 8)
  const popular = latestAll.slice(8, 16)

  return (
    <>
      <AdBanner />
      <LocationNewsFinder
        initialDivision={query.division}
        initialDistrict={query.district}
        initialUpazila={query.upazila}
      />

      <div className="main-container-inner py-2.5 grid grid-cols-12 gap-x-2.5">
        <div className="col-span-12 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold dark:text-white">আমার এলাকার খবর</h1>
              <p className="mt-1 text-sm text-[#607184] dark:text-gray-400">{label}</p>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {toBn(results.length)} টি সংবাদ
            </p>
          </div>
          <div className="mb-4 flex items-baseline">
            <div className="h-[2px] w-[50px] bg-[#D12026]" />
            <div className="h-[1px] w-full bg-[#E2E2E2] dark:bg-gray-700" />
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-1 gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((story) => (
                <ImageCard key={story.id} story={story} showSubtitle />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-gray-300 px-5 py-10 text-center dark:border-gray-700">
              <p className="text-gray-600 dark:text-gray-300">
                এই এলাকার কোনো সংবাদ এখনো পাওয়া যায়নি।
              </p>
              <a
                href="/topic/সব খবর"
                className="mt-3 inline-flex text-sm font-semibold text-[#D12026] hover:underline"
              >
                সব খবর দেখুন
              </a>
            </div>
          )}
        </div>

        <div className="col-span-12 lg:col-span-4">
          <ArticleSidebar latest={latest} popular={popular} moreHref="/topic/সব খবর" />
        </div>
      </div>
    </>
  )
}
