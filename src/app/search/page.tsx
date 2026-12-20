import type { Metadata } from 'next'
import { ARTICLE_DATA, type ArticleDetail } from '@/lib/articleData'
import { CATEGORY_DATA } from '@/lib/categoryData'
import { ALL_HOME_STORIES } from '@/lib/homeData'
import { ArticleSidebar } from '@/components/article/ArticleSidebar'
import { AdSlot } from '@/components/AdSlot'
import { SITE_NAME } from '@/lib/site'
import { getAllArticles, getLatestStories } from '@/lib/wp'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

interface SearchResult {
  id: string
  title: string
  snippet: string
  time?: string
  category?: string
}

export function generateMetadata({
  searchParams,
}: {
  searchParams: { q?: string }
}): Metadata {
  const q = searchParams.q || ''
  return { title: q ? `খুঁজুন: ${q} | ${SITE_NAME}` : `খুঁজুন | ${SITE_NAME}` }
}

function searchAll(
  raw: string,
  articles: ArticleDetail[] = Object.values(ARTICLE_DATA)
): SearchResult[] {
  const query = raw.trim().toLowerCase()
  if (!query) return []

  const results: SearchResult[] = []
  const seen = new Set<string>()

  const add = (result: SearchResult) => {
    if (seen.has(result.id)) return
    seen.add(result.id)
    results.push(result)
  }

  for (const article of articles) {
    const haystack =
      `${article.title} ${article.subtitle} ${article.body} ${article.tags.join(' ')} ${article.category}`.toLowerCase()
    if (haystack.includes(query)) {
      add({
        id: article.id,
        title: article.title,
        snippet: article.subtitle,
        time: article.published,
        category: article.category,
      })
    }
  }

  for (const story of ALL_HOME_STORIES) {
    const haystack =
      `${story.title} ${story.subtitle || ''} ${story.category || ''}`.toLowerCase()
    if (haystack.includes(query)) {
      add({
        id: story.id,
        title: story.title,
        snippet: story.subtitle || '',
        time: story.time,
        category: story.category,
      })
    }
  }

  for (const category of Object.values(CATEGORY_DATA)) {
    for (const story of category.stories) {
      const haystack = `${story.title} ${story.subtitle}`.toLowerCase()
      if (haystack.includes(query)) {
        add({
          id: story.id,
          title: story.title,
          snippet: story.subtitle,
          time: story.time,
          category: category.title,
        })
      }
    }
  }

  return results.slice(0, 40)
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string }
}) {
  const query = searchParams.q || ''
  const [articles, latestAll, siteSettings] = await Promise.all([
    getAllArticles(),
    getLatestStories(16),
    getSiteSettings(),
  ])
  const settings = mergeSettings(siteSettings)
  const results = searchAll(query, articles)
  const latest = latestAll.slice(0, 8)
  const popular = latestAll.slice(8, 16)

  return (
    <div className="main-container-inner">
      <div className="flex justify-center items-center dark:bg-inherit w-full h-[120px]">
        <AdSlot
          ad={settings.ads.banner}
          className="w-[970px] h-[90px] max-w-full overflow-hidden text-sm text-gray-400 dark:text-gray-500"
          placeholderClassName="w-[970px] h-[90px] max-w-full border border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm"
        />
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-full sm:col-span-2 border border-gray-200 dark:border-gray-700">
          <div className="w-full px-5 pt-5">
            <form action="/search" method="get">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="#D12026"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  name="q"
                  defaultValue={query}
                  placeholder="অনুসন্ধান করুন..."
                  className="block h-[38px] w-full pl-11 pr-8 text-md text-black border border-gray-300 focus:ring-transparent -mt-1 focus:border-gray-400 dark:bg-white dark:border-black dark:text-black dark:focus:border-black rounded-full placeholder-gray-300"
                />
              </div>
            </form>
          </div>

          <div className="p-5">
            {query ? (
              <>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  &ldquo;{query}&rdquo; এর জন্য {results.length} টি ফলাফল
                  পাওয়া গেছে
                </p>

                {results.length > 0 ? (
                  <div className="flex flex-col">
                    {results.map((result) => (
                      <a
                        key={result.id}
                        href={`/article/${result.id}`}
                        className="group py-4 border-b border-gray-200 dark:border-gray-700 last:border-0"
                      >
                        <h2 className="text-lg font-semibold text-[#121212] dark:text-white group-hover:text-blue-800 dark:group-hover:text-blue-300 line-clamp-2">
                          {result.title}
                        </h2>
                        {result.snippet && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                            {result.snippet}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1.5">
                          {result.category}
                          {result.time ? ` · ${result.time}` : ''}
                        </p>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 py-8 text-center">
                    কোনো ফলাফল পাওয়া যায়নি।
                  </p>
                )}
              </>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 py-8 text-center">
                অনুসন্ধান করতে উপরে কিছু লিখুন।
              </p>
            )}
          </div>
        </div>

        <div className="col-span-full sm:col-span-1">
          <ArticleSidebar
            latest={latest}
            popular={popular}
            moreHref="/topic/সব খবর"
            compact
          />
        </div>
      </div>
    </div>
  )
}
