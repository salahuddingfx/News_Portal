'use client'

import { useState } from 'react'
import { AdSlot } from '../AdSlot'
import { useSiteSettings } from '../SettingsProvider'

interface SideStory {
  id: string
  title: string
}

const BN = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
function toBn(n: number) {
  return String(n)
    .split('')
    .map((d) => (/[0-9]/.test(d) ? BN[parseInt(d)] : d))
    .join('')
}

export function ArticleSidebar({
  latest,
  popular,
  moreHref,
  compact = false,
  stickyMode = false,
}: {
  latest: SideStory[]
  popular: SideStory[]
  moreHref: string
  compact?: boolean
  stickyMode?: boolean
}) {
  const [tab, setTab] = useState<'latest' | 'popular'>('latest')
  const { ads } = useSiteSettings()
  const list = tab === 'latest' ? latest : popular
  const visibleList = stickyMode ? list.slice(0, 6) : list

  return (
    <div
      className={
        compact
          ? 'w-full'
          : 'grid grid-cols-1 place-items-center justify-center gap-y-3 w-full'
      }
    >
      {!compact && (
        <AdSlot
          ad={ads.articleSidebar}
          className="w-full flex items-center justify-center overflow-hidden text-sm text-gray-400 dark:text-gray-500"
          placeholderClassName={`w-full flex items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 text-gray-400 dark:text-gray-500 text-sm ${
            stickyMode ? 'min-h-[180px]' : 'min-h-[250px]'
          }`}
        />
      )}

      <div className={compact ? 'w-full' : 'w-full pb-5'}>
        <div className="text-2xl bg-[#2F343F] text-white whitespace-nowrap">
          <div className="flex">
            <button
              onClick={() => setTab('latest')}
              className={`w-full text-center px-4 transition-colors ${
                stickyMode ? 'py-2.5' : 'py-3'
              } ${tab === 'latest' ? 'bg-[#C92128]' : 'hover:bg-[#D12026]'}`}
            >
              সর্বশেষ
            </button>
            <button
              onClick={() => setTab('popular')}
              className={`w-full text-center px-4 transition-colors ${
                stickyMode ? 'py-2.5' : 'py-3'
              } ${tab === 'popular' ? 'bg-[#C92128]' : 'hover:bg-[#D12026]'}`}
            >
              জনপ্রিয়
            </button>
          </div>
        </div>

        <div className="tab-content w-full border border-t-0 border-gray-200 dark:border-gray-700">
          <div
            className={`flex flex-col justify-between ${
              stickyMode ? '' : 'max-h-[27rem] overflow-y-auto'
            }`}
          >
            {visibleList.map((story, i) => (
              <a
                key={story.id}
                href={`/article/${story.id}`}
                className={`group flex gap-3 items-start border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                  stickyMode ? 'px-3 py-2' : 'p-3'
                }`}
              >
                <span className="text-[#C92128] font-bold text-lg leading-none pt-0.5 shrink-0">
                  {toBn(i + 1)}
                </span>
                <h3
                  className={`${
                    stickyMode ? 'text-[14px]' : 'text-[15px]'
                  } font-semibold leading-snug text-[#121212] dark:text-white line-clamp-2 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors`}
                >
                  {story.title}
                </h3>
              </a>
            ))}
          </div>
        </div>

        <a
          href={moreHref}
          className={`block mx-auto bg-[#C92128] text-center hover:bg-[#b01a1f] transition-colors ${
            stickyMode ? 'py-3' : 'py-3.5'
          } ${compact ? '' : 'text-white font-medium'}`}
        >
          {compact ? (
            <p className="text-[1.625rem] text-white">সব খবর</p>
          ) : (
            'সব খবর'
          )}
        </a>
      </div>

      {!compact && !stickyMode && (
        <AdSlot
          ad={ads.sidebarBottom}
          className="w-full flex items-center justify-center overflow-hidden text-sm text-gray-400 dark:text-gray-500"
          placeholderClassName="w-full flex items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 min-h-[100px] text-gray-400 dark:text-gray-500 text-sm"
        />
      )}
    </div>
  )
}
