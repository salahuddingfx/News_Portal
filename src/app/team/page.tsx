import type { Metadata } from 'next'
import Image from 'next/image'
import { TEAM_GROUPS, type TeamMember } from '@/lib/teamData'
import { SITE_EDITOR, SITE_NAME } from '@/lib/site'

export const metadata: Metadata = {
  title: `আমাদের টিম | ${SITE_NAME}`,
  description: `${SITE_NAME}-এর সম্পাদক, সংবাদকর্মী ও ডেস্কের পরিচিতি।`,
}

function TeamCard({ member }: { member: TeamMember }) {
  const inner = (
    <div className="flex flex-col items-center group-hover:text-blue-700 group-hover:-translate-y-1 group-hover:scale-[1.015] transition-all duration-200">
      {member.image ? (
        <Image
          src={member.image}
          alt={member.name}
          width={160}
          height={160}
          sizes="(min-width: 768px) 160px, (min-width: 640px) 140px, 120px"
          className="aspect-square object-cover rounded-md w-[120px] h-[120px] sm:w-[140px] sm:h-[140px] md:w-[160px] md:h-[160px]"
        />
      ) : (
        <div className="aspect-square rounded-md w-[120px] h-[120px] sm:w-[140px] sm:h-[140px] md:w-[160px] md:h-[160px] bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-2xl font-bold text-gray-400">
          {member.name.charAt(0)}
        </div>
      )}
      <div className="p-2 text-center">
        <h3 className="text-[1.125rem] pb-1 text-dark dark:text-white leading-[24px]">
          {member.name}
        </h3>
        <p className="text-base text-gray-500 dark:text-white">{member.role}</p>
      </div>
    </div>
  )

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all duration-200 p-3 w-[140px] sm:w-[160px] md:w-[180px] border border-gray-100 dark:border-gray-700 hover:border-[#D40000]">
      <div style={{ padding: 2 }}>
        {member.href ? (
          <a className="block group" href={member.href}>
            {inner}
          </a>
        ) : (
          inner
        )}
      </div>
    </div>
  )
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="flex flex-col justify-center items-center w-full">
      <p className="text-2xl lg:text-[1.75rem] text-center font-bold dark:text-white">
        {title}
      </p>
      <div className="mt-2 mb-[15px] flex items-center justify-center w-[90%] max-w-[350px]">
        <div className="h-[2px] bg-[#E2E2E2] dark:bg-white w-full" />
        <div className="h-[2px] w-[150px] bg-[#D12026]" />
        <div className="h-[2px] bg-[#E2E2E2] dark:bg-white w-full" />
      </div>
    </div>
  )
}

function SubHeading({ title }: { title: string }) {
  return (
    <div className="mb-3 text-center">
      <p className="text-xl font-bold text-[#D40000]">{title}</p>
      <div className="h-[1px] w-12 bg-gray-300 dark:bg-gray-500 mx-auto mt-2" />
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
    <div className="main-container py-5">
      <div className="flex flex-col justify-center items-center mt-5">
        <div className="max-w-2xl text-center mb-5 px-2">
          <p className="text-lg font-bold text-[#D12026]">{SITE_NAME}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            সম্পাদক ও প্রকাশক: {SITE_EDITOR}। কক্সবাজার ও দেশ-বিদেশের নির্ভরযোগ্য সংবাদ
            পরিবেশনে নিয়োজিত আমাদের সম্পাদনা ও সংবাদকর্মী দল।
          </p>
        </div>
        <SectionHeading title={first.title} />

        <div className="flex flex-col items-center gap-4 w-full">
          {first.members.map((member) => (
            <TeamCard key={`${member.name}-${member.role}`} member={member} />
          ))}

          {sections.map((section) => (
            <div
              key={section.title}
              className="w-full flex flex-col items-center gap-4"
            >
              <SectionHeading title={section.title} />

              {section.groups.map((group, index) => (
                <div key={`${group.subtitle}-${index}`} className="w-full">
                  {group.subtitle && <SubHeading title={group.subtitle} />}
                  <div className="flex flex-wrap justify-center gap-4 border border-[#D40000] dark:border-[#D40000] rounded-lg px-2 py-4 w-full">
                    {group.members.map((member) => (
                      <TeamCard
                        key={`${member.name}-${member.role}-${index}`}
                        member={member}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-8 max-w-xl">
          টিমের আরও সদস্যের তথ্য ও ছবি শীঘ্রই যোগ করা হবে। সংশ্লিষ্ট তথ্য পাঠাতে
          আমাদের যোগাযোগ পাতার মাধ্যমে ইমেইল করুন।
        </p>
      </div>
    </div>
  )
}
