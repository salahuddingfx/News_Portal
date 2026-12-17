import Image from 'next/image'
import { Newspaper, PenLine, Users } from 'lucide-react'
import type { TeamMember } from '@/lib/teamData'

export function TeamAvatar({ member, featured }: { member: TeamMember; featured: boolean }) {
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
