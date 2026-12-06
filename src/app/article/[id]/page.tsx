import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ARTICLE_DATA, type ArticleDetail } from '@/lib/articleData'
import { CATEGORY_DATA, BN_TO_SLUG } from '@/lib/categoryData'
import { ALL_HOME_STORIES } from '@/lib/homeData'
import { ArticleContent } from '@/components/article/ArticleContent'
import { ArticleFooter } from '@/components/article/ArticleFooter'
import { ArticleSidebar } from '@/components/article/ArticleSidebar'
import { ReadingProgress } from '@/components/article/ReadingProgress'
import { AdBanner } from '@/components/home/AdBanner'
import { SITE_NAME, SITE_URL } from '@/lib/site'

function getArticle(id: string): ArticleDetail | null {
  return ARTICLE_DATA[id] || null
}

export function generateStaticParams() {
  return Object.keys(ARTICLE_DATA).map((id) => ({ id }))
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const article = getArticle(params.id)
  if (!article) return { title: `খবর | ${SITE_NAME}` }

  return {
    title: `${article.title} | ${SITE_NAME}`,
    description: article.subtitle,
    alternates: { canonical: `${SITE_URL}/article/${article.id}` },
    openGraph: {
      title: article.title,
      description: article.subtitle,
      type: 'article',
      siteName: SITE_NAME,
      url: `${SITE_URL}/article/${article.id}`,
      images: article.image ? [{ url: article.image, alt: article.alt || article.title }] : [],
    },
  }
}

export default function ArticlePage({ params }: { params: { id: string } }) {
  const article = getArticle(params.id)
  if (!article) notFound()

  const slug = BN_TO_SLUG[article.category] || article.categorySlug
  const category = CATEGORY_DATA[slug]

  const latestFromCategory = (category?.stories || [])
    .filter((story) => story.id !== article.id)
    .slice(0, 8)
  const latest = latestFromCategory.length ? latestFromCategory : ALL_HOME_STORIES.slice(0, 8)
  const popular = ALL_HOME_STORIES.filter((story) => story.id !== article.id).slice(0, 8)
  const moreHref = `/topic/${encodeURIComponent(category?.title || article.category)}`
  const related = latest.filter((story) => story.id !== article.id).slice(0, 3)
  const storyIndex = ALL_HOME_STORIES.findIndex((story) => story.id === article.id)
  const previous = storyIndex > 0 ? ALL_HOME_STORIES[storyIndex - 1] : null
  const next =
    storyIndex >= 0 && storyIndex < ALL_HOME_STORIES.length - 1
      ? ALL_HOME_STORIES[storyIndex + 1]
      : null

  return (
    <>
      <ReadingProgress />
      <AdBanner />
      <div className="main-container-inner grid grid-cols-12 gap-x-2.5 place-content-between py-2.5">
        <div className="col-span-12 lg:col-span-7 xl:col-span-8">
          <ArticleContent article={article} />
          <ArticleFooter
            related={related}
            previous={previous}
            next={next}
            moreHref={moreHref}
          />
        </div>
        <div className="col-span-12 lg:col-span-5 xl:col-span-4">
          <div className="article-sidebar-scroll lg:sticky lg:top-[150px] lg:max-h-[calc(100vh-170px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
            <ArticleSidebar latest={latest} popular={popular} moreHref={moreHref} />
          </div>
        </div>
      </div>
    </>
  )
}
