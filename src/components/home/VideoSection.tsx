'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Play, X, Youtube } from 'lucide-react'
import { useSiteSettings } from '../SettingsProvider'

/** Extract a clean 11-char YouTube video ID from either an ID or a full URL. */
function extractYoutubeId(raw: string): string {
  const s = String(raw || '').trim()
  if (!s) return ''
  const urlMatch = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(s)
  if (urlMatch) return urlMatch[1]
  const clean = s.split(/[?&#/]/)[0]
  return clean
}

export function VideoSection() {
  const [activeVideo, setActiveVideo] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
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

  // Gentle auto-scroll when there are multiple videos; pauses on hover/touch/modal.
  useEffect(() => {
    const el = trackRef.current
    if (!el || VIDEO_DATA.length <= 1 || paused || activeVideo) return
    let rafId = 0
    let carry = 0
    const step = () => {
      if (el.scrollWidth > el.clientWidth + 4) {
        carry += 0.45
        if (carry >= 1) {
          const px = Math.floor(carry)
          carry -= px
          if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) {
            el.scrollLeft = 0
          } else {
            el.scrollLeft += px
          }
        }
      }
      rafId = window.requestAnimationFrame(step)
    }
    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [VIDEO_DATA.length, paused, activeVideo])

  const hasVideos = VIDEO_DATA.length > 0

  return (
    <section className="section-padding">
      <div className="main-container">
        <div className="mb-[15px]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-black dark:text-white">ভিডিও</h2>
            {YOUTUBE_CHANNEL_URL && (
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-0.5 text-sm font-semibold text-black hover:text-[#D12026] dark:text-white dark:hover:text-[#ff7a7e] transition-colors"
              >
                আরও দেখুন <ChevronRight className="w-4 h-4" />
              </a>
            )}
          </div>
          <div className="mt-1 flex items-baseline">
            <div className="h-[2px] w-[50px] bg-[#D12026]" />
            <div className="h-[1px] bg-[#E2E2E2] dark:bg-white w-full" />
          </div>
        </div>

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
            <div
              ref={trackRef}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onTouchStart={() => setPaused(true)}
              onTouchEnd={() => setPaused(false)}
              className="flex gap-3.5 overflow-x-auto scrollbar-hide pb-1"
            >
              {VIDEO_DATA.map((video, idx) => {
                const ytId = extractYoutubeId(video.id)
                if (!ytId) return null
                return (
                  <button
                    key={`${ytId}-${idx}`}
                    type="button"
                    onClick={() => setActiveVideo(ytId)}
                    className="group text-left shrink-0 w-[82%] sm:w-[48%] lg:w-[32.2%]"
                    aria-label={`ভিডিও চালান: ${video.title}`}
                  >
                    <div className="relative w-full rounded-md aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
                        alt={video.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
                )
              })}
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
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-black shadow-2xl">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo}?autoplay=1`}
                title="YouTube video player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
