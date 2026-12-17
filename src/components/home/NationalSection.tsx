import Image from 'next/image'
import { NATIONAL_STORIES, type HomeStory } from '@/lib/homeData'
import { SectionHeading } from './SectionHeading'
import { TextStory } from './StoryBits'

export function NationalSection({ stories = NATIONAL_STORIES }: { stories?: HomeStory[] }) {
  const list = stories.length ? stories : NATIONAL_STORIES
  const big = list[0]
  const left = list.slice(1, 5)
  const right = list.slice(5, 9)

  return (
    <section className="section-padding">
      <div className="main-container">
        <SectionHeading title="কক্সবাজার" href="/topic/কক্সবাজার" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 content-start gap-3">
          {/* Left: 4 text links in a 2-col grid */}
          <div className="grid grid-cols-2 gap-3">
            {left.map((story) => (
              <TextStory key={story.id} story={story} />
            ))}
          </div>

          {/* Middle: big lead card */}
          <div>
            <a href={`/article/${big.id}`} className="group block">
              <div className="relative w-full rounded-md aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
                <Image
                  src={big.image}
                  alt={big.title}
                  fill
                  sizes="(min-width: 1024px) 420px, (min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <h3 className="rest-lead-story-title dark:text-white pt-3 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors line-clamp-2">
                {big.title}
              </h3>
              <div className="line-clamp-2 text-[#515151] dark:text-gray-300 text-sm mt-1">
                {big.subtitle}
              </div>
            </a>
          </div>

          {/* Right: 4 text links */}
          <div className="md:col-span-2 lg:col-span-1 md:order-3">
            <div className="grid grid-cols-1 gap-y-3">
              {right.map((story) => (
                <TextStory key={story.id} story={story} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
