import Image from 'next/image'
import { LEAD_STORIES, type HomeStory } from '@/lib/homeData'

export function MobileLead({ stories = LEAD_STORIES }: { stories?: HomeStory[] }) {
  const main = (stories.length ? stories : LEAD_STORIES)[0]

  return (
    <div className="main-container dark:text-white lg:hidden">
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
            <Image
              src={main.image}
              alt={main.title}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center transition duration-100 ease-out group-hover:scale-105"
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
  )
}
