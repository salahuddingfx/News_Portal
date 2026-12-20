import type { Metadata } from 'next'
import { SITE_NAME } from '@/lib/site'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

export const metadata: Metadata = {
  title: `আমাদের সম্পর্কে | ${SITE_NAME}`,
  description: `${SITE_NAME} (কক্সবাজার ফোকাস) - কক্সবাজার ও দেশ-বিদেশের নির্ভরযোগ্য বাংলা অনলাইন নিউজ পোর্টাল সম্পর্কে জানুন।`,
}

export default async function AboutPage() {
  const brand = (await mergeSettings(await getSiteSettings())).brand

  return (
    <div className="min-h-screen">
      <section className="py-10">
        <div className="container-main max-w-3xl">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-[2px] w-[40px] bg-[#D12026]"></div>
            <h1 className="text-3xl font-bold text-black dark:text-white">আমাদের সম্পর্কে</h1>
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
            <p>
              ফোকাস কক্সবাজার (focuscoxsbazar.com) একটি জনপ্রিয় বাংলা অনলাইন নিউজ পোর্টাল। নির্ভীক,
              অনুসন্ধানী, তথ্যনির্ভর ও স্বাধীন সাংবাদিকতার অঙ্গীকার নিয়ে যাত্রা শুরু করেছে এই অনলাইন
              সংবাদমাধ্যম।
            </p>
            <p>
              আধুনিক প্রযুক্তির সর্বোচ্চ ব্যবহার করে ১০ মে ২০২৬ থেকে focuscoxsbazar.com দেশ-বিদেশের
              সর্বশেষ ও তাৎক্ষণিক সংবাদ পাঠকদের কাছে পৌঁছে দেওয়ার কাজ করে যাচ্ছে।
            </p>
            <p>
              এই নিউজ পোর্টালে থাকছে সর্বশেষ ও ব্রেকিং নিউজ, দেশ-বিদেশ, রাজনীতি, অর্থনীতি, বিনোদন,
              লাইফস্টাইল, বিশেষ প্রতিবেদন, সংস্কৃতি, শিক্ষা, তথ্যপ্রযুক্তি, স্বাস্থ্য, খেলাধুলা, কলাম ও
              ফিচারসহ বিভিন্ন বিষয়ের সংবাদ ও তথ্য।
            </p>
            <p>
              দেশের উদ্যমী ও তরুণ সাংবাদিকদের সমন্বয়ে গড়ে উঠেছে focuscoxsbazar.com News-এর দক্ষ ও
              মেধাবী সংবাদকর্মী দল। বস্তুনিষ্ঠ ও তথ্যভিত্তিক সংবাদ পরিবেশনের মাধ্যমে পাঠকদের কাছে সত্য ও
              গুরুত্বপূর্ণ তথ্য দ্রুত পৌঁছে দেওয়াই আমাদের লক্ষ্য।
            </p>
            <p>
              দেশের সীমানা পেরিয়ে বিশ্বের বিভিন্ন প্রান্তে ছড়িয়ে থাকা বাংলা ভাষাভাষী মানুষের সঙ্গে একটি
              তথ্যের সেতুবন্ধন তৈরি এবং অনলাইন সাংবাদিকতায় নতুন মাত্রা যোগ করার প্রত্যয়ে এগিয়ে যাচ্ছে
              focuscoxsbazar.com।
            </p>
            <p>
              তথ্যনির্ভর সংবাদ ও বস্তুনিষ্ঠ সাংবাদিকতার নির্ভরযোগ্য ঠিকানা—focuscoxsbazar.com।
            </p>
            <p className="font-semibold text-black dark:text-white">The Home of Meaningful News.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
