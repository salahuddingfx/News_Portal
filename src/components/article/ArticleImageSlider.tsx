'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { toBnNumber } from '@/lib/readingTime'

export interface SlideImage {
  src: string
  alt: string
}

export function ArticleImageSlider({
  images,
  caption,
}: {
  images: SlideImage[]
  caption?: string
}) {
  const [index, setIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)

  if (images.length === 0) return null

  if (images.length === 1) {
    const single = images[0]
    return (
      <figure>
        <div className="relative w-full aspect-video overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
          <Image
            src={single.src}
            alt={single.alt}
            fill
            priority
            sizes="(min-width: 1024px) 800px, 100vw"
            className="object-cover"
          />
        </div>
        {caption && (
          <figcaption className="flex items-center justify-center gap-3 mt-1 mb-4 text-sm text-gray-600 dark:text-gray-400">
            {caption}
          </figcaption>
        )}
      </figure>
    )
  }

  const prev = () => setIndex((i) => (i - 1 + images.length) % images.length)
  const next = () => setIndex((i) => (i + 1) % images.length)

  return (
    <figure>
      <div
        className="relative w-full aspect-video overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800 select-none group"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') prev()
          if (e.key === 'ArrowRight') next()
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return
          const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current
          touchStartX.current = null
          if (Math.abs(delta) > 40) {
            if (delta > 0) prev()
            else next()
          }
        }}
      >
        <div
          className="flex h-full w-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {images.map((img, i) => (
            <div key={`${img.src}-${i}`} className="relative h-full w-full shrink-0">
              <Image
                src={img.src}
                alt={img.alt}
                fill
                priority={i === 0}
                sizes="(min-width: 1024px) 800px, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        <span className="absolute top-2.5 right-2.5 rounded-full bg-black/60 text-white text-xs font-semibold px-2.5 py-1 backdrop-blur-sm">
          {toBnNumber(index + 1)} / {toBnNumber(images.length)}
        </span>

        <button
          type="button"
          onClick={prev}
          aria-label="আগের ছবি"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/55 hover:bg-[#D12026] text-white flex items-center justify-center transition-colors shadow-md sm:opacity-90 sm:group-hover:opacity-100"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={next}
          aria-label="পরের ছবি"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/55 hover:bg-[#D12026] text-white flex items-center justify-center transition-colors shadow-md sm:opacity-90 sm:group-hover:opacity-100"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1.5 backdrop-blur-sm">
          {images.map((img, i) => (
            <button
              key={`dot-${img.src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`ছবি ${toBnNumber(i + 1)}`}
              className={`h-2 rounded-full transition-all ${
                i === index ? 'w-5 bg-[#D12026]' : 'w-2 bg-white/75 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>

      {caption && (
        <figcaption className="flex items-center justify-center gap-3 mt-1 mb-4 text-sm text-gray-600 dark:text-gray-400">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}
