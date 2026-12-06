import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowUpRight, Mail, Newspaper, PenLine, Users } from 'lucide-react'
import { TEAM_GROUPS, type TeamMember } from '@/lib/teamData'
import { SITE_EDITOR, SITE_EMAIL, SITE_NAME, SITE_TAGLINE } from '@/lib/site'
import { toBnNumber } from '@/lib/readingTime'

export const metadata: Metadata = {
  title: `আমাদের টিম | ${SITE_NAME}`,
  description: `${SITE_NAME}-এর সম্পাদক, সংবাদকর্মী ও ডেস্কের পরিচিতি।`,
}

function MemberAvatar({ member, featured }: { member: TeamMember; featured: boolean }) {
  if (member.image) {
    return (
      <Image
        src={member.image}
        alt={member.name}
        width={160}
        height={160}
        sizes="(min-width: 640px) 96px, 80px"
        className={`shrink-0 rounded-2xl object-cover shadow-lg shadow-[#D12026]/15 ${
          featured ? 'h-24 w-24' : 'h-20 w-20'
        }`}
      />
    )
  }

  const role = `${member.name} ${member.role}`
  const Icon = role.includes('সম্পাদক')
    ? PenLine
    : role.includes('প্রতিবেদক')
      ? PenLine
      : role.includes('ডেস্ক') || role.includes('সংবাদ')
        ? Newspaper
        : Users

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#E33A40] via-[#D12026] to-[#7d1115] text-white shadow-lg shadow-[#D12026]/20 ${
        featured ? 'h-24 w-24' : 'h-20 w-20'
      }`}
      aria-hidden="true"
    >
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgba(255,255,255,0.38),transparent_48%)]" />
      <span className="absolute -bottom-5 -right-4 h-16 w-16 rounded-full border border-white/20" />
      <Icon className={featured ? 'relative h-9 w-9' : 'relative h-8 w-8'} strokeWidth={1.8} />
    </div>
  )
}

function TeamCard({ member, featured = false }: { member: TeamMember; featured?: boolean }) {
  const content = (
    <div className="relative flex h-full flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <MemberAvatar member={member} featured={featured} />
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            featured
              ? 'bg-[#D12026]/10 text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]'
              : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'
          }`}
        >
          {featured ? 'নেতৃত্ব' : 'টিম মেম্বার'}
        </span>
      </div>

      <div className="min-w-0">
        <h3 className="text-lg font-bold leading-snug text-[#121212] dark:text-white">
          {member.name}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          {member.role}
        </p>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-700">
        <span className="text-[11px] font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">
          {SITE_NAME}
        </span>
        {member.href ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D12026]">
            প্রোফাইল
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ) : (
          <span className="text-[11px] text-gray-400 dark:text-gray-500">শীঘ্রই</span>
        )}
      </div>
    </div>
  )

  const cardClass = `group relative overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl dark:bg-[#181818] ${
    featured
      ? 'border-[#D12026]/30 bg-gradient-to-br from-white to-[#fff7f7] dark:from-[#181818] dark:to-[#211315]'
      : 'border-gray-200 hover:border-[#D12026]/30 dark:border-gray-700'
  }`

  if (member.href) {
    return (
      <a href={member.href} className={cardClass}>
        {content}
      </a>
    )
  }

  return <article className={cardClass}>{content}</article>
}

function SectionHeader({
  eyebrow,
  title,
  description,
  count,
}: {
  eyebrow: string
  title: string
  description: string
  count: number
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D12026]">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-bold text-[#121212] dark:text-white">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>
      <span className="inline-flex w-fit items-center rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-500 dark:border-gray-700 dark:bg-[#181818] dark:text-gray-400">
        {toBnNumber(count)} জন সদস্য
      </span>
    </div>
  )
}

export default function TeamPage() {
  const first = TEAM_GROUPS[0]
  const sections: { title: string; groups: typeof TEAM_GROUPS }[] = []

  for (const group of TEAM_GROUPS.slice(1)) {
    let section = sections.find((s) => s.title === group.title)
    if (!section) {
      section = { title: group.title, groups: [] }
      sections.push(section)
    }
    section.groups.push(group)
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-[#2F343F] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(209,32,38,0.45),transparent_52%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.08),transparent_45%)]" />
        <div className="absolute -right-20 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="absolute -right-6 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full border border-white/10" />

        <div className="main-container relative py-10 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-gray-200 backdrop-blur">
            <Users className="h-3.5 w-3.5 text-[#ff8b8f]" aria-hidden="true" />
            আমাদের পরিচিতি
          </span>
          <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">আমাদের টিম</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-gray-300 sm:text-base">
            {SITE_NAME}-এর সম্পাদনা, সংবাদ ও অনলাইন ডেস্কের মানুষজন। কক্সবাজার ও
            দেশ-বিদেশের নির্ভরযোগ্য সংবাদ পাঠকের কাছে পৌঁছে দেওয়াই আমাদের লক্ষ্য।
          </p>

          <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-gray-200">
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
              সম্পাদক ও প্রকাশক: {SITE_EDITOR}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
              কক্সবাজার, বাংলাদেশ
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
              {SITE_TAGLINE}
            </span>
          </div>
        </div>
      </section>

      <div className="main-container py-8 sm:py-10">
        <section aria-label="সম্পাদনা ও প্রকাশনা">
          <SectionHeader
            eyebrow="সম্পাদনা"
            title={first.title}
            description="সম্পাদনা ও প্রকাশনার দায়িত্বে থাকা আমাদের নেতৃত্ব।"
            count={first.members.length}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {first.members.map((member, index) => (
              <TeamCard
                key={`${member.name}-${member.role}`}
                member={member}
                featured={index === 0}
              />
            ))}
          </div>
        </section>

        {sections.map((section) => (
          <section key={section.title} className="mt-10" aria-label={section.title}>
            <SectionHeader
              eyebrow="সংবাদ কক্ষ"
              title={section.title}
              description="প্রতিদিনের সংবাদ সংগ্রহ, যাচাই ও প্রকাশের সঙ্গে যুক্ত আমাদের ডেস্ক।"
              count={section.groups.reduce((total, group) => total + group.members.length, 0)}
            />

            {section.groups.map((group, index) => (
              <div key={`${group.subtitle}-${index}`}>
                {group.subtitle && (
                  <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#D12026]/10 px-3 py-1 text-xs font-bold text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]">
                    <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                    {group.subtitle}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {group.members.map((member) => (
                    <TeamCard
                      key={`${member.name}-${member.role}-${index}`}
                      member={member}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}

        <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-900/30 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#D12026] shadow-sm dark:bg-[#181818]">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold text-[#121212] dark:text-white">
                টিমের আরও তথ্য ও ছবি শীঘ্রই যোগ করা হবে
              </p>
              <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                সংশ্লিষ্ট তথ্য পাঠাতে আমাদের যোগাযোগ পাতার মাধ্যমে ইমেইল করুন।
              </p>
            </div>
          </div>
          <a
            href={`mailto:${SITE_EMAIL}`}
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-[#D12026] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#b01a1f]"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            ইমেইল করুন
          </a>
        </div>
      </div>
    </div>
  )
}
