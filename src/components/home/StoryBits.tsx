import Image from 'next/image'

export interface StoryLike {
  id: string
  title: string
  subtitle?: string
  image: string
  time?: string
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBn(n: number) {
  return String(n)
    .split('')
    .map((d) => (/\d/.test(d) ? BN_DIGITS[parseInt(d)] : d))
    .join('')
}

/** Small horizontal card: 4/9 image + 5/9 title (matches the real top-news side lists). */
export function SmallStory({ story }: { story: StoryLike }) {
  return (
    <a href={`/article/${story.id}`} className="group grid grid-cols-9 gap-2">
      <div className="relative col-span-4 rounded aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
        <Image
          src={story.image}
          alt={story.title}
          fill
          sizes="(min-width: 1024px) 150px, (min-width: 640px) 18vw, 38vw"
          className="object-cover"
        />
      </div>
      <div className="col-span-5 w-full pl-1">
        <h3 className="text-[15px] font-semibold leading-snug text-[#121212] dark:text-white line-clamp-3 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors">
          {story.title}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{story.time}</p>
      </div>
    </a>
  )
}

/** Plain text link with title + time, used in the কক্সবাজার section columns. */
export function TextStory({ story }: { story: StoryLike }) {
  return (
    <a href={`/article/${story.id}`} className="group block">
      <h3 className="text-[15px] font-semibold leading-snug text-[#121212] dark:text-white line-clamp-3 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors">
        {story.title}
      </h3>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{story.time}</p>
    </a>
  )
}

/** Image card with title (used in রাজনীতি / আন্তর্জাতিক). */
export function ImageCard({ story, showSubtitle = false }: { story: StoryLike; showSubtitle?: boolean }) {
  return (
    <a href={`/article/${story.id}`} className="group block">
      <div className="relative w-full rounded aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
        <Image
          src={story.image}
          alt={story.title}
          fill
          sizes="(min-width: 1024px) 320px, (min-width: 768px) 45vw, 100vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <h3 className="main-title-post dark:text-white pt-2 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors line-clamp-3">
        {story.title}
      </h3>
      {showSubtitle && (
        <p className="text-sm text-[#515151] dark:text-gray-300 line-clamp-2 mt-1">{story.subtitle}</p>
      )}
    </a>
  )
}
