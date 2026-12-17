import { TICKER_STORIES, type HomeStory } from '@/lib/homeData'

function RssIcon() {
  return (
    <svg
      className="h-7 w-7 shrink-0 sm:h-[43px] sm:w-[43px]"
      fill="#D12026"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path className="rss-wave rss-wave-1" d="M9.9 5C6.8 5 4 6.4 2.2 8.7l1.1 1.1c1.6-2 4-3.2 6.7-3.2s5.1 1.3 6.7 3.2l1.1-1.1C15.8 6.4 13 5 9.9 5z" />
      <path className="rss-wave rss-wave-2" d="M9.9 8c-2.3 0-4.3 1.1-5.6 2.8l1.1 1.1c1-1.4 2.6-2.4 4.5-2.4s3.5.9 4.5 2.4l1.1-1.1C14.2 9.1 12.2 8 9.9 8z" />
      <path className="rss-wave rss-wave-3" d="M9.9 11c-1.5 0-2.7.8-3.4 2l1.1 1.1c.4-.9 1.3-1.6 2.3-1.6s2 .7 2.3 1.6l1.1-1.1c-.7-1.2-1.9-2-3.4-2z" />
      <circle className="rss-dot" cx="9.9" cy="15.3" r="1" />
    </svg>
  )
}

export function FeaturedBar({ stories = TICKER_STORIES }: { stories?: HomeStory[] }) {
  const list = stories.length ? stories : TICKER_STORIES
  const items = [...list, ...list]

  return (
    <div className="main-container overflow-hidden">
      <div className="flex items-center gap-x-2 py-1.5 sm:gap-x-3">
        <RssIcon />

        <div className="curveD flex text-white text-[.72rem] leading-5 font-medium shrink-0 sm:text-[.9rem] sm:leading-7">
          <div className="curveDesign">
            <span className="block pl-0.5 sm:pl-1">আলোচিত</span>
          </div>
          <div className="curveDesign2">
            <span className="block pl-2 pr-2 sm:pl-4 sm:pr-3">খবর</span>
          </div>
        </div>

        <div className="ml-2 flex-1 min-w-0 overflow-hidden border-l-2 border-[#E9E9E9] pl-2 sm:ml-3 sm:pl-3">
          <div className="flex w-max gap-8 animate-dm-marquee">
            {items.map((story, i) => (
              <a
                key={`${story.id}-${i}`}
                href={`/article/${story.id}`}
                className="text-[13px] text-[#2F343F] dark:text-gray-200 hover:text-[#D12026] whitespace-nowrap sm:text-[15px]"
              >
                {story.title}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
