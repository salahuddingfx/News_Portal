import type { Metadata } from 'next'
import Image from 'next/image'
import { Facebook, Twitter, MessageCircle, Linkedin } from 'lucide-react'
import { SITE_NAME } from '@/lib/site'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

export const metadata: Metadata = {
  title: `সাফল্যের সহযাত্রী হতে চাইলে | ${SITE_NAME}`,
  description: `প্রতিশ্রুতিশীল ও উদ্যমী তরুণদের জন্য ${SITE_NAME}-এ কাজ করার সুবর্ণ সুযোগ।`,
}

export default async function CareerPage() {
  const brand = (await mergeSettings(await getSiteSettings())).brand
  const careerEmail = brand.careerEmail
  const shareUrl = encodeURIComponent('https://focuscoxsbazar.com/career')
  const shareText = encodeURIComponent('সাফল্যের সহযাত্রী হতে চাইলে')

  return (
    <div>
      <div className="relative h-40 sm:h-[370px] md:h-[170px] lg:h-[370px] bg-[#121212] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(209,32,38,0.38),transparent_65%)]" />
        <div className="relative flex flex-col items-center gap-2 px-4 text-center">
          <Image
            src="/media/logoDark.png"
            alt={SITE_NAME}
            width={183}
            height={64}
            className="h-10 sm:h-16 w-auto"
          />
          <p className="text-white text-sm sm:text-lg font-semibold">ক্যারিয়ার</p>
        </div>
      </div>

      <div className="main-container-latest py-5">
        <div className="rounded">
          <div className="flex flex-col items-start justify-start sm:flex-row my-5 gap-x-2.5">
            <div className="flex-1 pt-5 sm:pt-0">
              <div>
                <h1 className="text-2xl font-bold dark:text-white">
                  সাফল্যের সহযাত্রী হতে চাইলে
                </h1>
                <div className="mt-1 mb-[5px] flex items-baseline">
                  <div className="h-[2px] w-[50px] bg-[#D12026]" />
                  <div className="h-[1px] bg-[#E2E2E2] dark:bg-gray-700 w-full" />
                </div>
              </div>

              <div className="mt-2.5 text-[#515151] dark:text-gray-300 subTitlePost">
                <p className="mb-4">
                  কক্সবাজারের নির্ভরযোগ্য গণমাধ্যম {SITE_NAME}। প্রতিশ্রুতিশীল, উদ্যমী ও
                  সৃজনশীল তরুণরাই আমাদের শক্তি। সর্বোচ্চ পেশাদারিত্ব বজায় রেখে
                  বস্তুনিষ্ঠ সংবাদ প্রকাশই আমাদের লক্ষ্য।
                </p>
                <p className="mb-4">
                  সংবাদিকতায় ক্যারিয়ার গঠনে পরিশ্রম, মেধা ও সততার কোনো বিকল্প
                  নেই। তেমনই একদল তরুণ সাংবাদিক নিয়ে {SITE_NAME} কক্সবাজার ও
                  দেশ-বিদেশের সংবাদ নিয়ে সাফল্যের সাথে এগিয়ে যাচ্ছে। চমৎকার কাজের
                  পরিবেশ ও পেশাদারিত্ব বিবেচনায় কক্সবাজারের শীর্ষস্থানীয় অনলাইন
                  গণমাধ্যমে পরিণত হয়েছে {SITE_NAME}।
                </p>
                <p className="mb-4">
                  প্রতিভার বিকাশ সাধন ও চর্চার সুযোগ সৃষ্টির দায়িত্ব আমাদের।
                  সিদ্ধান্ত আপনার। {SITE_NAME}-এর সাফল্যের সঙ্গী হয়ে যারা অনেক দূর
                  যেতে চান তারা যোগাযোগ করতে পারেন। ই-মেইল:{' '}
                  <a
                    href={`mailto:${careerEmail}`}
                    className="text-blue-600 underline"
                  >
                    {careerEmail}
                  </a>
                </p>
              </div>

              <div className="flex flex-row items-center justify-start gap-5 mt-2.5">
                <div>
                  <p className="text-md font-bold dark:text-white">শেয়ার করুন: </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="ফেসবুকে শেয়ার করুন"
                    className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="এক্সে শেয়ার করুন"
                    className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                  <a
                    href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="হোয়াটসঅ্যাপে শেয়ার করুন"
                    className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="লিংকডইনে শেয়ার করুন"
                    className="w-9 h-9 rounded-full bg-[#0A66C2] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
          <hr className="mb-2.5 border-gray-200 dark:border-gray-700" />
        </div>
      </div>
    </div>
  )
}
