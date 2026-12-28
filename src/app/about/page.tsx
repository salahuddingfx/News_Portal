import type { Metadata } from 'next'
import { SITE_NAME } from '@/lib/site'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

export const metadata: Metadata = {
  title: `আমাদের সম্পর্কে | ${SITE_NAME}`,
  description: `${SITE_NAME} (কক্সবাজার ফোকাস) - কক্সবাজার ও দেশ-বিদেশের নির্ভরযোগ্য বাংলা অনলাইন নিউজ পোর্টাল সম্পর্কে জানুন।`,
}

export default async function AboutPage() {
  const settings = mergeSettings(await getSiteSettings())
  const brand = settings.brand
  const about = settings.about
  const paragraphs = String(about.paragraphs || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)

  return (
    <div className="min-h-screen">
      <section className="py-10">
        <div className="container-main max-w-3xl">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-[2px] w-[40px] bg-[#D12026]"></div>
            <h1 className="text-3xl font-bold text-black dark:text-white">{about.heading}</h1>
          </div>

          <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-700 bg-[#F9F9F9] dark:bg-[#1a1a1a] px-5 py-4">
            <p className="text-sm font-semibold text-[#D12026]">{brand.siteNameBn}</p>
            <p className="text-xl font-bold text-black dark:text-white">{brand.siteName}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{brand.tagline}</p>
          </div>

          <div className="text-gray-700 dark:text-gray-300 leading-relaxed space-y-5">
            <p>
              <strong className="text-black dark:text-white">সম্পাদক ও প্রকাশক:</strong> {brand.editor}
            </p>
            {paragraphs.map((text, index) => (
              <p key={index}>{text}</p>
            ))}
            {about.tagline && (
              <p className="font-semibold text-black dark:text-white">{about.tagline}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
