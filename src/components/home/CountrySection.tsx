'use client'

import { useState } from 'react'
import {
  COUNTRY_STORIES,
  NATIONAL_STORIES,
  POLITICS_STORIES,
  type HomeStory,
} from '@/lib/homeData'
import { SectionHeading } from './SectionHeading'
import { ImageCard, toBn } from './StoryBits'

type Tab = 'latest' | 'popular'

export function CountrySection({
  stories = COUNTRY_STORIES,
  popularStories = [...NATIONAL_STORIES.slice(0, 3), ...POLITICS_STORIES.slice(0, 3)],
}: {
  stories?: HomeStory[]
  popularStories?: HomeStory[]
}) {
  const [tab, setTab] = useState<Tab>('latest')

  const grid = stories.length ? stories : COUNTRY_STORIES
  const latest = grid.slice(0, 6)
  const popular = popularStories.length
    ? popularStories
    : [...NATIONAL_STORIES.slice(0, 3), ...POLITICS_STORIES.slice(0, 3)]
  const list = tab === 'latest' ? latest : popular

  return (
    <section className="section-padding">
      <div className="main-container">
        <div className="grid grid-cols-1 lg:grid-cols-3 content-start gap-3">
          {/* Left: more news cards */}
          <div className="lg:col-span-2">
            <SectionHeading title="আরও খবর" href="/topic/সব খবর" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {grid.map((story) => (
                <ImageCard key={story.id} story={story} showSubtitle />
              ))}
            </div>
          </div>

          {/* Right: সর্বশেষ / জনপ্রিয় sidebar */}
          <div className="md:mt-6">
            <div className="text-2xl bg-[#2F343F] text-white whitespace-nowrap">
              <div className="flex">
                <button
                  onClick={() => setTab('latest')}
                  className={`flex-1 px-4 py-2 text-center transition-colors ${
                    tab === 'latest' ? 'bg-[#C92128]' : 'hover:bg-[#D12026]'
                  }`}
                >
                  সর্বশেষ
                </button>
                <button
                  onClick={() => setTab('popular')}
                  className={`flex-1 px-4 py-2 text-center transition-colors ${
                    tab === 'popular' ? 'bg-[#C92128]' : 'hover:bg-[#D12026]'
                  }`}
                >
                  জনপ্রিয়
                </button>
              </div>
            </div>

            <div className="tab-content w-full border border-t-0 border-gray-200 dark:border-gray-700">
              <div className="flex flex-col justify-between">
                {list.map((story, i) => (
                  <a
                    key={`${story.id}-${i}`}
                    href={`/article/${story.id}`}
                    className="group flex gap-3 items-start p-3 border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <span className="text-[#C92128] font-bold text-lg leading-none pt-0.5 shrink-0">
                      {toBn(i + 1)}
                    </span>
                    <h3 className="text-[15px] font-semibold leading-snug text-[#121212] dark:text-white line-clamp-2 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors">
                      {story.title}
                    </h3>
                  </a>
                ))}
              </div>
            </div>

            <a
              href="/topic/সব খবর"
              className="block mx-auto py-3.5 bg-[#C92128] text-center text-white font-medium hover:bg-[#b01a1f] transition-colors"
            >
              সব খবর
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
