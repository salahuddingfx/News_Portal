import type { Metadata } from 'next'
import { SITE_NAME } from '@/lib/site'

export const metadata: Metadata = {
  title: `শর্তাবলী | ${SITE_NAME}`,
  description: `${SITE_NAME} ব্যবহারের শর্তাবলী।`,
}

export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <section className="py-10">
        <div className="container-main max-w-3xl">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-[2px] w-[40px] bg-[#D12026]"></div>
            <h1 className="text-3xl font-bold text-black dark:text-white">শর্তাবলী</h1>
          </div>
          <div className="text-gray-700 dark:text-gray-300 leading-relaxed space-y-5">
            <p>
              {SITE_NAME} ওয়েবসাইট ব্যবহার করার মাধ্যমে আপনি নিম্নলিখিত শর্তাবলীতে সম্মত হচ্ছেন। অনুগ্রহ করে এই শর্তাবলী সাবধানে পড়ুন।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">কনটেন্ট ব্যবহার</h2>
            <p>
              এই ওয়েবসাইটের সকল সংবাদ, ছবি ও ভিডিও {SITE_NAME}-এর সম্পত্তি। অনুমতি ছাড়া কোনও কনটেন্ট পুনরুৎপাদন বা বিতরণ করা যাবে না।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">দায়বদ্ধতা</h2>
            <p>
              আমরা সঠিক ও নির্ভরযোগ্য সংবাদ প্রকাশের সর্বোচ্চ চেষ্টা করি। তবে কোনও তথ্যের জন্য সরাসরি দায়বদ্ধ থাকব না।
            </p>
            <h2 className="text-xl font-bold text-black dark:text-white pt-4">পরিবর্তন</h2>
            <p>
              {SITE_NAME} যেকোনো সময় এই শর্তাবলী পরিবর্তন করার অধিকার সংরক্ষণ করে।
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
