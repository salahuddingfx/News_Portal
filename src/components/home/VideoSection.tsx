'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Play, X, Youtube } from 'lucide-react'
import { SectionHeading } from './SectionHeading'
import { useSiteSettings } from '../SettingsProvider'

export function VideoSection() {
  const [activeVideo, setActiveVideo] = useState<string | null>(null)
  const { videos } = useSiteSettings()
  const VIDEO_DATA = videos.items
  const YOUTUBE_CHANNEL_URL = videos.channelUrl

  useEffect(() => {
    if (!activeVideo) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveVideo(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeVideo])

  const hasVideos = VIDEO_DATA.length > 0

  return (
    <section className="section-padding">
      <div className="main-container">
        {YOUTUBE_CHANNEL_URL ? (
          <SectionHeading title="ভিডিও" href={YOUTUBE_CHANNEL_URL} />
        ) : (
          <div className="mb-[15px]">
            <h2 className="text-2xl font-bold text-black dark:text-white">ভিডিও</h2>
            <div className="mt-1 flex items-baseline">
              <div className="h-[2px] w-[50px] bg-[#D12026]" />
              <div className="h-[1px] bg-[#E2E2E2] dark:bg-white w-full" />
            </div>
          </div>
        )}

        {!hasVideos ? (
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#1a1a1a] px-6 py-10 text-center">
            <Youtube className="w-10 h-10 mx-auto text-[#D12026]" aria-hidden />
            <h3 className="mt-3 text-lg font-bold text-black dark:text-white">ভিডিও শীঘ্রই যুক্ত হবে</h3>
            <p className="mt-1 text-sm text-[#515151] dark:text-gray-300">
              আমাদের YouTube চ্যানেলের সর্বশেষ ভিডিও এখানেই দেখা যাবে।
            </p>
            {YOUTUBE_CHANNEL_URL && (
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-4 inline-flex"
              >
                YouTube চ্যানেল দেখুন
              </a>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {VIDEO_DATA.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setActiveVideo(video.id)}
                  className="group text-left"
                  aria-label={`ভিডিও চালান: ${video.title}`}
                >
                  <div className="relative w-full rounded-md aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
                    <Image
                      src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                      alt={video.title}
                      fill
                      sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/40">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D12026] text-white shadow-lg">
                        <Play className="w-5 h-5 fill-current" />
                      </span>
                    </span>
                  </div>
                  <h3 className="rest-lead-story-title dark:text-white pt-2 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors line-clamp-2">
                    {video.title}
                  </h3>
                </button>
              ))}
            </div>

            {YOUTUBE_CHANNEL_URL && (
              <div className="mt-4 text-right">
                <a
                  href={YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D12026] hover:underline font-semibold"
                >
                  সব ভিডিও দেখুন →
                </a>
              </div>
            )}
          </>
        )}
      </div>

      {/* Inline player modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setActiveVideo(null)}
          role="dialog"
          aria-modal="true"
          aria-label="ভিডিও প্লেয়ার"
        >
          <div className="relative w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo}?autoplay=1`}
                title="YouTube ভিডিও"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
