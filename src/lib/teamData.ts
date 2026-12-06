// Team data for The Focus Cox's Bazar
export interface TeamMember {
  name: string
  role: string
  image: string
  href: string
}

export interface TeamGroup {
  title: string
  subtitle: string
  members: TeamMember[]
}

export const TEAM_GROUPS: TeamGroup[] = [
  {
    title: 'আমরা',
    subtitle: '',
    members: [
      {
        name: 'এইচএম ফরিদুল আলম শাহীন',
        role: 'সম্পাদক ও প্রকাশক',
        image: '',
        href: '',
      },
      {
        name: 'ফোকাস কক্সবাজার',
        role: 'সংবাদ ও সম্পাদনা ডেস্ক',
        image: '',
        href: '',
      },
    ],
  },
  {
    title: 'সংবাদ কক্ষ',
    subtitle: 'নিউজ ডেস্ক',
    members: [
      {
        name: 'ফোকাস ডেস্ক',
        role: 'বার্তা ও অনলাইন',
        image: '',
        href: '',
      },
      {
        name: 'ফোকাস প্রতিবেদক',
        role: 'মাঠ প্রতিবেদন ও অনুসন্ধান',
        image: '',
        href: '',
      },
    ],
  },
]
