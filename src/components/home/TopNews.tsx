import { LEAD_STORIES } from '@/lib/homeData'
import { SmallStory } from './StoryBits'

export function TopNews() {
  const main = LEAD_STORIES[0]
  const left = LEAD_STORIES.slice(1, 6)
  const middleSub = LEAD_STORIES.slice(6, 8)
  const right = LEAD_STORIES.slice(8, 10)

  return (
    <section className="section-padding">
      <div className="main-container dark:text-white">
        {/* Mobile/tablet lead story directly below the ad area, matching the category-page lead block */}
        <div className="lg:hidden">
          <div className="mb-2.5">
            <a href={`/topic/${encodeURIComponent(main.category)}`} className="group block">
              <h2 className="text-2xl font-bold text-black dark:text-white group-hover:text-blue-800">
                {main.category}
              </h2>
              <div className="mt-1 mb-[15px] flex items-baseline">
                <div className="h-[2px] w-[50px] bg-[#D12026]" />
                <div className="h-[1px] bg-[#E2E2E2] dark:bg-white w-full" />
              </div>
            </a>
          </div>

          <div className="group mb-5">
            <a href={`/article/${main.id}`} title={main.title}>
              <div className="relative aspect-video w-full overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                <img
                  src={main.image}
                  alt={main.title}
                  className="w-full h-full object-cover object-center transition duration-100 ease-out group-hover:scale-105"
                />
              </div>
              <h2 className="category-title-catSec pt-2.5 pl-1 text-[#2F343F] dark:text-white group-hover:text-blue-800 group-hover:dark:text-blue-300 line-clamp-3">
                {main.title}
              </h2>
              {main.subtitle && (
                <p className="subTitlePost line-clamp-2 mt-2 text-[#515151] dark:text-white pl-1">
                  {main.subtitle}
                </p>
              )}
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full">
          {/* Left column — 5 small stories */}
          <div className="lg:col-span-3 w-full flex flex-col gap-4">
            {left.map((story) => (
              <SmallStory key={story.id} story={story} />
            ))}
          </div>

          {/* Middle — lead story + 2 sub stories */}
          <div className="lg:col-span-6">
            <div className="hidden lg:block group relative aspect-video w-full overflow-hidden rounded-md bg-gray-100 dark:bg-gray-800">
              <a href={`/article/${main.id}`}>
                <img
                  src={main.image}
                  alt={main.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute bottom-0 w-full custom-gradient-lead-story p-3 sm:p-4">
                  <h2 className="text-xl sm:text-2xl lg:text-[1.7rem] font-bold text-white leading-snug line-clamp-3">
                    {main.title}
                  </h2>
                </div>
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-[13px]">
              {middleSub.map((story) => (
                <SmallStory key={story.id} story={story} />
              ))}
            </div>
          </div>

          {/* Right column — ad + 2 small stories */}
          <div className="lg:col-span-3 w-full flex flex-col gap-4">
            <div className="hidden lg:flex items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 h-[250px] w-full text-gray-400 dark:text-gray-500 text-sm">
              বিজ্ঞাপন
            </div>
            {right.map((story) => (
              <SmallStory key={story.id} story={story} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
