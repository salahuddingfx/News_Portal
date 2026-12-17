// Team data for The Focus Cox's Bazar
export interface TeamMember {
  slug: string
  name: string
  role: string
  image: string
  /** Optional life story shown on /team/[slug]; leave empty to show a placeholder. */
  bio?: string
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
        slug: 'hm-faridul-alam-shahin',
        name: 'এইচএম ফরিদুল আলম শাহীন',
        role: 'সম্পাদক ও প্রকাশক',
        image: '',
      },
      {
        slug: 'focus-coxs-bazar',
        name: 'ফোকাস কক্সবাজার',
        role: 'সংবাদ ও সম্পাদনা ডেস্ক',
        image: '',
      },
    ],
  },
  {
    title: 'সংবাদ কক্ষ',
    subtitle: 'নিউজ ডেস্ক',
    members: [
      {
        slug: 'focus-desk',
        name: 'ফোকাস ডেস্ক',
        role: 'বার্তা ও অনলাইন',
        image: '',
      },
      {
        slug: 'focus-reporter',
        name: 'ফোকাস প্রতিবেদক',
        role: 'মাঠ প্রতিবেদন ও অনুসন্ধান',
        image: '',
      },
    ],
  },
]
