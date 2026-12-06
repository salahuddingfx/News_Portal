import { POLITICS_STORIES } from '@/lib/homeData'
import { SectionHeading } from './SectionHeading'
import { ImageCard } from './StoryBits'

export function PoliticsSection() {
  return (
    <section className="section-padding">
      <div className="main-container">
        <SectionHeading title="সর্বশেষ" href="/topic/সব খবর" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mt-5 gap-5">
          {POLITICS_STORIES.map((story) => (
            <ImageCard key={story.id} story={story} />
          ))}
        </div>
      </div>
    </section>
  )
}
