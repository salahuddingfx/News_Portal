import type { Metadata } from 'next'
import { SITE_NAME } from '@/lib/site'

export const metadata: Metadata = {
  title: `গোপনীয়তা নীতি | ${SITE_NAME}`,
  description: `${SITE_NAME}-এর গোপনীয়তা নীতি।`,
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <section className="py-10">
        <div className="container-main max-w-3xl">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-[2px] w-[40px] bg-[#D12026]"></div>
            <h1 className="text-3xl font-bold text-black dark:text-white">গোপনীয়তা নীতি</h1>
          </div>
          <div className="text-gray-700 dark:text-gray-300 leading-relaxed space-y-5">
            <p>
              {SITE_NAME} আমাদের পাঠকদের গোপনীয়তাকে অত্যন্ত গুরুত্ব দেয়। এই নীতিতে আমরা ব্যাখ্যা করেছি কীভাবে আমরা আপনার তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখি।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">তথ্য সংগ্রহ</h2>
            <p>
              আমরা আপনার নাম, ইমেইল ঠিকানা এবং অন্যান্য যোগাযোগের তথ্য সংগ্রহ করতে পারি যখন আপনি আমাদের সাথে যোগাযোগ করেন বা আমাদের সেবা ব্যবহার করেন।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">তথ্যের ব্যবহার</h2>
            <p>
              সংগৃহীত তথ্য আমরা আমাদের সেবার মান উন্নয়ন, পাঠকদের সাথে যোগাযোগ এবং ব্যক্তিগতকৃত অভিজ্ঞতা প্রদানের জন্য ব্যবহার করি।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">কুকিজ</h2>
            <p>
              আমাদের ওয়েবসাইট অভিজ্ঞতা উন্নত করতে কুকিজ ব্যবহার করে। আপনি আপনার ব্রাউজার সেটিংস থেকে কুকিজ নিয়ন্ত্রণ করতে পারেন।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">যোগাযোগ</h2>
            <p>
              গোপনীয়তা নীতি সম্পর্কে কোনো প্রশ্ন থাকলে আমাদের সাথে যোগাযোগ করুন।
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
