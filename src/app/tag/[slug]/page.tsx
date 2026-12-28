import type { Metadata } from 'next'
import Image from 'next/image'
import { AdBanner } from '@/components/home/AdBanner'
import { ArticleSidebar } from '@/components/article/ArticleSidebar'
import { ImageCard, type StoryLike } from '@/components/home/StoryBits'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { getLatestStories, getTagStories } from '@/lib/wp'

interface TagPageProps {
  params: { slug: string }
}

function decode(raw: string) {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function generateMetadata({ params }: TagPageProps): Metadata {
  const tag = decode(params.slug)
  const title = `#${tag} | ${SITE_NAME}`
  const canonical = `${SITE_URL}/tag/${encodeURIComponent(tag)}`
  return {
    title,
    description: `“${tag}” ট্যাগের সব খবর`,
    alternates: { canonical },
    openGraph: { title, description: `“${tag}” ট্যাগের সব খবর`, url: canonical, type: 'website', siteName: SITE_NAME },
  }
}

export default async function TagPage({ params }: TagPageProps) {
  const tag = decode(params.slug)

  const [tagStories, latestAll] = await Promise.all([getTagStories([tag], 60), getLatestStories(16)])
  const stories: StoryLike[] = tagStories || []

  const lead = stories[0]
  const sideCards = stories.slice(1, 5)
  const remaining = stories.slice(5)
  const latest = stories.slice(0, 8)
  const popular = latestAll.slice(0, 8)

  return (
    <>
      <AdBanner />
      <div className="main-container-inner py-2.5 grid grid-cols-12 gap-x-2.5 place-content-between">
        {/* Main column */}
        <div className="col-span-12 md:col-span-6 lg:col-span-8">
          <div className="mb-2.5">
            <h1 className="text-2xl font-bold dark:text-white">#{tag}</h1>
            <div className="mt-1 mb-[15px] flex items-baseline">
              <div className="h-[2px] w-[50px] bg-[#D12026]" />
              <div className="h-[1px] bg-[#E2E2E2] w-full" />
            </div>

            {!lead && (
              <p className="py-10 text-center text-gray-500 dark:text-gray-400">
                এই ট্যাগে এখনো কোনো খবর নেই।
              </p>
            )}

            {lead && (
              <>
                <div className="grid grid-cols-12 gap-2.5 mt-2.5">
                  {/* Lead article */}
                  <div className="col-span-12 lg:col-span-6 group">
                    <a href={`/article/${lead.id}`} title={lead.title}>
                      <div className="relative overflow-hidden bg-cover bg-no-repeat">
                        <div className="relative aspect-video overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                          <Image
                            src={lead.image}
                            alt={lead.title}
                            fill
                            priority
                            sizes="(min-width: 1024px) 420px, (min-width: 768px) 50vw, 100vw"
                            className="object-cover object-center transition duration-100 ease-out group-hover:scale-105"
                          />
                        </div>
                      </div>
                      <div className="flex flex-col flex-wrap items-start group">
                        <h2 className="category-title-catSec pt-2.5 pl-1 text-[#2F343F] dark:text-white group-hover:text-blue-800 group-hover:dark:text-blue-300 line-clamp-3">
                          {lead.title}
                        </h2>
                        {lead.subtitle && (
                          <p className="subTitlePost line-clamp-2 mt-2 text-[#515151] dark:text-white pl-1">
                            {lead.subtitle}
                          </p>
                        )}
                      </div>
                    </a>
                  </div>

                  {/* Four text cards */}
                  <div className="col-span-12 lg:col-span-6">
                    <div className="grid grid-cols-2 gap-2.5 items-start">
                      {sideCards.map((story) => (
                        <div key={story.id}>
                          <a
                            href={`/article/${story.id}`}
                            className="flex flex-wrap items-start justify-between group"
                          >
                            <h3 className="main-title-post dark:text-white group-hover:text-blue-800 group-hover:dark:text-blue-300 line-clamp-3">
                              {story.title}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{story.time}</p>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Remaining stories */}
                {remaining.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
                    {remaining.map((story) => (
                      <ImageCard key={story.id} story={story} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-span-12 md:col-span-6 lg:col-span-4">
          <ArticleSidebar latest={latest} popular={popular} moreHref={`/tag/${encodeURIComponent(tag)}`} />
        </div>
      </div>
    </>
  )
}
