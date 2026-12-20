import Image from 'next/image'
import { LEAD_STORIES, type HomeStory } from '@/lib/homeData'
import { SmallStory } from './StoryBits'
import { AdSlot } from '../AdSlot'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

export async function TopNews({ stories = LEAD_STORIES }: { stories?: HomeStory[] }) {
  const settings = mergeSettings(await getSiteSettings())
  const list = stories.length ? stories : LEAD_STORIES
  const main = list[0]
  const left = list.slice(1, 6)
  const middleSub = list.slice(6, 8)
  const right = list.slice(8, 10)

  return (
    <section className="section-padding">
      <div className="main-container dark:text-white">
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
                <Image
                  src={main.image}
                  alt={main.title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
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
            <AdSlot
              ad={settings.ads.homeInline}
              className="hidden lg:flex h-[250px] w-full items-center justify-center overflow-hidden text-sm text-gray-400 dark:text-gray-500"
              placeholderClassName="hidden lg:flex items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 h-[250px] w-full text-gray-400 dark:text-gray-500 text-sm"
            />
            {right.map((story) => (
              <SmallStory key={story.id} story={story} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
