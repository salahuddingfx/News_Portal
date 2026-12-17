import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ArticleDetail } from '@/lib/articleData'
import { CATEGORY_DATA, BN_TO_SLUG } from '@/lib/categoryData'
import { ArticleContent } from '@/components/article/ArticleContent'
import { ArticleFooter } from '@/components/article/ArticleFooter'
import { ArticleSidebar } from '@/components/article/ArticleSidebar'
import { ReadingProgress } from '@/components/article/ReadingProgress'
import { AdBanner } from '@/components/home/AdBanner'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { getArticleDetail, getCategoryStories, getLatestStories } from '@/lib/wp'

type RelatedStory = {
  id: string
  title: string
  subtitle: string
  image: string
  time: string
}

export async function generateMetadata({
  params,
}: {
  params: { id: string }
}): Promise<Metadata> {
  const article = await getArticleDetail(params.id)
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

export default async function ArticlePage({ params }: { params: { id: string } }) {
  const [article, latestAll] = await Promise.all([
    getArticleDetail(params.id),
    getLatestStories(30),
  ])
  if (!article) notFound()

  const slug = BN_TO_SLUG[article.category] || article.categorySlug
  const category = CATEGORY_DATA[slug]

  const categoryStories: RelatedStory[] =
    (await getCategoryStories([article.category, article.categorySlug], 10)) ??
    category?.stories ??
    []

  const latestFromCategory = categoryStories
    .filter((story) => story.id !== article.id)
    .slice(0, 8)
  const latest = latestFromCategory.length ? latestFromCategory : latestAll.slice(0, 8)
  const popular = latestAll.filter((story) => story.id !== article.id).slice(0, 8)
  const moreHref = `/topic/${encodeURIComponent(category?.title || article.category)}`
  const related = latest.filter((story) => story.id !== article.id).slice(0, 3)
  const storyIndex = latestAll.findIndex((story) => story.id === article.id)
  const previous = storyIndex > 0 ? latestAll[storyIndex - 1] : null
  const next =
    storyIndex >= 0 && storyIndex < latestAll.length - 1 ? latestAll[storyIndex + 1] : null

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
          <div className="lg:sticky lg:top-[150px]" data-article-sidebar>
            <ArticleSidebar
              latest={latest}
              popular={popular}
              moreHref={moreHref}
              stickyMode
            />
          </div>
        </div>
      </div>
    </>
  )
}
