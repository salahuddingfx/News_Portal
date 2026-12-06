export function SectionHeading({ title, href }: { title: string; href: string }) {
  return (
    <a href={href} className="block group">
      <div className="flex justify-between items-baseline">
        <h2 className="text-2xl font-bold text-black dark:text-white">{title}</h2>
        <div className="flex gap-1 items-center">
          <p className="text-base text-[#777] dark:text-white group-hover:text-blue-800 transition-colors">
            আরও পড়ুন
          </p>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-3.5 h-3.5 text-[#D12026]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
      <div className="mt-1 mb-[15px] flex items-baseline">
        <div className="h-[2px] w-[50px] bg-[#D12026]" />
        <div className="h-[1px] bg-[#E2E2E2] dark:bg-white w-full" />
      </div>
    </a>
  )
}
