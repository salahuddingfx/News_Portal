import type { Metadata } from 'next'
import Image from 'next/image'
import { Facebook, Twitter, MessageCircle, Linkedin, Briefcase, MapPin, Clock, CalendarDays } from 'lucide-react'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'
import CareerApplyForm from '@/components/CareerApplyForm'

export const metadata: Metadata = {
  title: `সাফল্যের সহযাত্রী হতে চাইলে | ${SITE_NAME}`,
  description: `প্রতিশ্রুতিশীল ও উদ্যমী তরুণদের জন্য ${SITE_NAME}-এ কাজ করার সুবর্ণ সুযোগ।`,
}

function splitLines(value: string): string[] {
  return String(value || '')
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)
}

export default async function CareerPage() {
  const settings = mergeSettings(await getSiteSettings())
  const brand = settings.brand
  const career = settings.career
  const careerEmail = (career.applyEmail || brand.careerEmail || '').trim()
  const shareUrl = encodeURIComponent(`${SITE_URL}/career`)
  const shareText = encodeURIComponent(career.heading || 'সাফল্যের সহযাত্রী হতে চাইলে')
  const introParagraphs = splitLines(career.intro)
  const openings = Array.isArray(career.openings)
    ? career.openings.filter((o) => String(o?.title || '').trim() !== '')
    : []
  const positions = openings.map((o) => String(o.title).trim()).filter(Boolean)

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
          <p className="text-white text-sm sm:text-lg font-semibold">{career.heroTitle}</p>
        </div>
      </div>

      <div className="main-container-latest py-5">
        <div className="rounded">
          <div className="flex flex-col items-start justify-start sm:flex-row my-5 gap-x-2.5">
            <div className="flex-1 pt-5 sm:pt-0">
              <div>
                <h1 className="text-2xl font-bold dark:text-white">{career.heading}</h1>
                <div className="mt-1 mb-[5px] flex items-baseline">
                  <div className="h-[2px] w-[50px] bg-[#D12026]" />
                  <div className="h-[1px] bg-[#E2E2E2] dark:bg-gray-700 w-full" />
                </div>
              </div>

              <div className="mt-2.5 text-[#515151] dark:text-gray-300 subTitlePost">
                {introParagraphs.map((text, index) => (
                  <p key={index} className="mb-4">
                    {text}
                  </p>
                ))}
                {careerEmail && (
                  <p className="mb-4">
                    যোগাযোগ করতে ই-মেইল করুন:{' '}
                    <a href={`mailto:${careerEmail}`} className="text-blue-600 underline">
                      {careerEmail}
                    </a>
                  </p>
                )}
              </div>

              {/* Current job openings (managed from Admin → সেটিংস → ক্যারিয়ার) */}
              <section className="mt-6">
                <h2 className="text-xl font-bold text-black dark:text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#D12026]" />
                  {career.openingsTitle}
                </h2>
                <div className="mt-1 mb-4 flex items-baseline">
                  <div className="h-[2px] w-[50px] bg-[#D12026]" />
                  <div className="h-[1px] bg-[#E2E2E2] dark:bg-gray-700 w-full" />
                </div>

                {openings.length === 0 ? (
                  <p className="text-[#515151] dark:text-gray-400">{career.emptyOpenings}</p>
                ) : (
                  <div className="space-y-4">
                    {openings.map((job, index) => {
                      const requirements = splitLines(job.requirements)
                      const description = splitLines(job.description)
                      return (
                        <article
                          key={index}
                          className="rounded-lg border border-gray-200 dark:border-gray-700 bg-[#F9F9F9] dark:bg-[#1a1a1a] p-5"
                        >
                          <h3 className="text-lg font-bold text-black dark:text-white">{job.title}</h3>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
                            {job.type && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-4 h-4 text-[#D12026]" />
                                {job.type}
                              </span>
                            )}
                            {job.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-4 h-4 text-[#D12026]" />
                                {job.location}
                              </span>
                            )}
                            {job.deadline && (
                              <span className="inline-flex items-center gap-1">
                                <CalendarDays className="w-4 h-4 text-[#D12026]" />
                                আবেদনের শেষ তারিখ: {job.deadline}
                              </span>
                            )}
                          </div>
                          {description.length > 0 && (
                            <div className="mt-3 text-[#515151] dark:text-gray-300 space-y-2">
                              {description.map((line, i) => (
                                <p key={i}>{line}</p>
                              ))}
                            </div>
                          )}
                          {requirements.length > 0 && (
                            <div className="mt-3">
                              <p className="font-semibold text-black dark:text-white">যোগ্যতা ও শর্তাবলি:</p>
                              <ul className="mt-1 list-disc pl-5 space-y-1 text-[#515151] dark:text-gray-300">
                                {requirements.map((line, i) => (
                                  <li key={i}>{line}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <a
                            href="#apply"
                            className="inline-block mt-4 rounded bg-[#D12026] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                          >
                            এই পদে আবেদন করুন
                          </a>
                        </article>
                      )
                    })}
                  </div>
                )}
                {career.note && (
                  <p className="mt-4 text-sm text-[#515151] dark:text-gray-400">{career.note}</p>
                )}
              </section>

              {/* Online application form (stored in Admin → চাকরির আবেদন) */}
              <section id="apply" className="mt-8 scroll-mt-24">
                <h2 className="text-xl font-bold text-black dark:text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#D12026]" />
                  অনলাইনে আবেদন করুন
                </h2>
                <div className="mt-1 mb-4 flex items-baseline">
                  <div className="h-[2px] w-[50px] bg-[#D12026]" />
                  <div className="h-[1px] bg-[#E2E2E2] dark:bg-gray-700 w-full" />
                </div>
                <p className="mb-4 text-sm text-[#515151] dark:text-gray-400">
                  নিচের ফর্মে তথ্য দিয়ে PDF ফরম্যাটে সিভি সংযুক্ত করুন। আবেদন সম্পাদনা দলের কাছে পৌঁছে যাবে এবং
                  তারা ইমেইল বা ফোনে যোগাযোগ করবে।
                </p>
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1a1a1a] p-5">
                  <CareerApplyForm positions={positions} email={careerEmail} />
                </div>
              </section>

              <div className="flex flex-row items-center justify-start gap-5 mt-6">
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
