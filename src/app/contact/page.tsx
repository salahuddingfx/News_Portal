import type { Metadata } from 'next'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'
import { SITE_NAME } from '@/lib/site'

export const metadata: Metadata = {
  title: `যোগাযোগ | ${SITE_NAME}`,
  description: `${SITE_NAME}-এর সাথে যোগাযোগ করুন।`,
}

export default async function ContactPage() {
  const settings = mergeSettings(await getSiteSettings())
  const contact = settings.contact
  const editor = settings.brand.editor

  return (
    <div className="min-h-screen">
      <section className="py-10">
        <div className="container-main max-w-3xl">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-[2px] w-[40px] bg-[#D12026]"></div>
            <h1 className="text-3xl font-bold text-black dark:text-white">যোগাযোগ</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6 text-gray-700 dark:text-gray-300">
              <div>
                <h3 className="font-bold text-black dark:text-white mb-1">সম্পাদক ও প্রকাশক</h3>
                <p>{editor}</p>
              </div>
              <div>
                <h3 className="font-bold text-black dark:text-white mb-1">ঠিকানা</h3>
                <p>{contact.address}</p>
              </div>
              {contact.phone && (
                <div>
                  <h3 className="font-bold text-black dark:text-white mb-1">ফোন</h3>
                  <a href={`tel:${contact.phone}`} className="hover:text-[#D12026]">
                    {contact.phone}
                  </a>
                </div>
              )}
              <div>
                <h3 className="font-bold text-black dark:text-white mb-1">ইমেইল</h3>
                <a href={`mailto:${contact.email}`} className="hover:text-[#D12026]">
                  {contact.email}
                </a>
              </div>
              {contact.facebook && (
                <div>
                  <h3 className="font-bold text-black dark:text-white mb-1">ফেসবুক</h3>
                  <a
                    href={contact.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1877F2] hover:underline break-all"
                  >
                    {settings.brand.siteName} Facebook Page
                  </a>
                </div>
              )}
            </div>

            <form action={`mailto:${contact.email}`} method="post" encType="text/plain" className="space-y-4">
              <input
                type="text"
                name="name"
                placeholder="আপনার নাম"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1a1a1a] text-black dark:text-white focus:outline-none focus:border-[#D12026]"
              />
              <input
                type="email"
                name="email"
                placeholder="আপনার ইমেইল"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1a1a1a] text-black dark:text-white focus:outline-none focus:border-[#D12026]"
              />
              <textarea
                name="message"
                rows={5}
                placeholder="আপনার বার্তা"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1a1a1a] text-black dark:text-white focus:outline-none focus:border-[#D12026]"
              />
              <button type="submit" className="btn-primary w-full">
                পাঠান
              </button>
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                সরাসরি ইমেইল করতে চাইলে{' '}
                <a href={`mailto:${contact.email}`} className="text-[#D12026] underline">
                  {contact.email}
                </a>{' '}
                ব্যবহার করুন।
              </p>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
