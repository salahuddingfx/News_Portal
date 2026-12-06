export function HamburgerIcon({
  open = false,
  className = '',
}: {
  open?: boolean
  className?: string
}) {
  return (
    <span className={`relative flex h-5 w-5 flex-col justify-between py-[3px] ${className}`} aria-hidden="true">
      <span
        className={`block h-[2px] w-full self-center rounded-full bg-current transition-all duration-300 ease-out ${
          open ? 'translate-y-[6px] rotate-45' : 'group-hover:w-4'
        }`}
      />
      <span
        className={`block h-[2px] w-full self-center rounded-full bg-current transition-all duration-300 ease-out ${
          open ? 'scale-x-0 opacity-0' : 'group-hover:w-3 group-hover:opacity-70'
        }`}
      />
      <span
        className={`block h-[2px] w-full self-center rounded-full bg-current transition-all duration-300 ease-out ${
          open ? '-translate-y-[6px] -rotate-45' : 'group-hover:w-4'
        }`}
      />
    </span>
  )
}
