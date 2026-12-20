import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Mail, Users } from 'lucide-react'
import { TeamAvatar } from '@/components/team/TeamAvatar'
import { SITE_EMAIL, SITE_NAME, SITE_URL, SITE_TAGLINE } from '@/lib/site'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

interface TeamDetailProps {
  params: { slug: string }
}

function findMember(slug: string, groups: Awaited<ReturnType<typeof loadTeam>>) {
  for (const group of groups) {
    const member = group.members.find((item) => item.slug === slug)
    if (member) return { member, group }
  }
  return null
}

async function loadTeam() {
  return mergeSettings(await getSiteSettings()).team
}

// Team data lives in the CMS — render on demand and refresh every 5 minutes
// so newly added members/profiles appear without a redeploy.
export const revalidate = 300

export async function generateMetadata({ params }: TeamDetailProps): Promise<Metadata> {
  const found = findMember(params.slug, await loadTeam())
  if (!found) return { title: `টিম | ${SITE_NAME}` }

  return {
    title: `${found.member.name} | ${SITE_NAME}`,
    description: `${found.member.name} — ${found.member.role}, ${SITE_NAME}। ${SITE_TAGLINE}।`,
    alternates: { canonical: `${SITE_URL}/team/${found.member.slug}` },
    openGraph: {
      title: `${found.member.name} | ${SITE_NAME}`,
      description: `${found.member.name} — ${found.member.role}`,
      url: `${SITE_URL}/team/${found.member.slug}`,
      siteName: SITE_NAME,
      type: 'profile',
    },
  }
}

export default async function TeamDetailPage({ params }: TeamDetailProps) {
  const found = findMember(params.slug, await loadTeam())
  if (!found) notFound()

  const { member, group } = found

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-[#2F343F] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(209,32,38,0.45),transparent_52%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.08),transparent_45%)]" />
        <div className="absolute -right-16 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full border border-white/10" />

        <div className="main-container relative py-8 sm:py-12">
          <Link
            href="/team"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-200 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            আমাদের টিম
          </Link>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
            <TeamAvatar member={member} featured />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-gray-200">
                <Users className="h-3.5 w-3.5 text-[#ff8b8f]" aria-hidden="true" />
                {group.title}
                {group.subtitle ? ` · ${group.subtitle}` : ''}
              </span>
              <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">{member.name}</h1>
              <p className="mt-1.5 text-sm text-gray-300 sm:text-base">{member.role}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="main-container py-8 sm:py-10">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2">
            <div className="h-[2px] w-[40px] bg-[#D12026]" />
            <h2 className="text-xl font-bold text-black dark:text-white">জীবনবৃত্তি</h2>
          </div>

          <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#181818]">
            {member.bio ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300 sm:text-base">
                {member.bio}
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400 sm:text-base">
                {member.name} ({member.role})-এর জীবনবৃত্তি ও বিস্তারিত তথ্য শীঘ্রই যুক্ত হবে।
                তথ্য পাঠাতে আমাদের যোগাযোগ পাতার মাধ্যমে ইমেইল করুন।
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#D12026] shadow-sm dark:bg-[#181818]">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-[#121212] dark:text-white">যোগাযোগ করুন</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{SITE_NAME}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/contact"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#D12026] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#b01a1f]"
              >
                যোগাযোগ পাতা
              </a>
              <a
                href={`mailto:${SITE_EMAIL}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-[#D12026] hover:text-[#D12026] dark:border-gray-600 dark:text-gray-300"
              >
                ইমেইল
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
