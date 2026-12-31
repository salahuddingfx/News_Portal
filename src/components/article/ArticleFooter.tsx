import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ImageCard, type StoryLike } from '@/components/home/StoryBits'

interface ArticleFooterProps {
  related: StoryLike[]
  previous: { id: string; title: string } | null
  next: { id: string; title: string } | null
  moreHref: string
}

export function ArticleFooter({ related, previous, next, moreHref }: ArticleFooterProps) {
  return (
    <>
      {related.length > 0 && (
        <section className="mt-10 border-t border-gray-200 pt-5 dark:border-gray-700">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold dark:text-white">সম্পর্কিত খবর</h2>
            <a
              href={moreHref}
              className="text-sm font-semibold text-[#D12026] hover:underline dark:text-[#ff7a7e]"
            >
              আরও দেখুন
            </a>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((story) => (
              <ImageCard key={story.id} story={story} />
            ))}
          </div>
        </section>
      )}

      {(previous || next) && (
        <nav
          className="my-8 grid grid-cols-2 gap-2.5 sm:gap-3"
          aria-label="সংবাদ নেভিগেশন"
        >
          {previous ? (
            <a
              href={`/article/${previous.id}`}
              className="group flex min-w-0 items-start gap-2 sm:gap-3 rounded-lg border border-gray-200 p-3 sm:p-4 transition-colors hover:border-[#D12026]/40 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900/40"
            >
              <ArrowLeft className="mt-0.5 h-4 w-4 shrink-0 text-[#D12026]" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  আগের খবর
                </span>
                <span className="mt-1 line-clamp-2 text-xs sm:text-sm font-semibold leading-snug text-[#121212] group-hover:text-[#D12026] dark:text-white dark:group-hover:text-[#ff7a7e]">
                  {previous.title}
                </span>
              </span>
            </a>
          ) : (
            <div />
          )}

          {next ? (
            <a
              href={`/article/${next.id}`}
              className="group flex min-w-0 items-start justify-end gap-2 sm:gap-3 rounded-lg border border-gray-200 p-3 sm:p-4 text-right transition-colors hover:border-[#D12026]/40 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900/40"
            >
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  পরের খবর
                </span>
                <span className="mt-1 line-clamp-2 text-xs sm:text-sm font-semibold leading-snug text-[#121212] group-hover:text-[#D12026] dark:text-white dark:group-hover:text-[#ff7a7e]">
                  {next.title}
                </span>
              </span>
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[#D12026]" aria-hidden="true" />
            </a>
          ) : (
            <div />
          )}
        </nav>
      )}
    </>
  )
}
