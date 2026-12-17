import { POLITICS_STORIES, type HomeStory } from '@/lib/homeData'
import { SectionHeading } from './SectionHeading'
import { ImageCard } from './StoryBits'

export function PoliticsSection({ stories = POLITICS_STORIES }: { stories?: HomeStory[] }) {
  const list = stories.length ? stories : POLITICS_STORIES

  return (
    <section className="section-padding">
      <div className="main-container">
        <SectionHeading title="সর্বশেষ" href="/topic/সব খবর" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mt-5 gap-5">
          {list.map((story) => (
            <ImageCard key={story.id} story={story} />
          ))}
        </div>
      </div>
    </section>
  )
}
