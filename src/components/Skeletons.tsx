function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-gray-200/80 motion-reduce:animate-none dark:bg-gray-800/80 ${className}`}
      aria-hidden="true"
    />
  )
}

function StoryRowSkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="h-20 w-28 shrink-0 sm:h-24 sm:w-32" />
      <div className="min-w-0 flex-1 space-y-2 py-1">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  )
}

function SidebarStorySkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="h-16 w-20 shrink-0" />
      <div className="min-w-0 flex-1 space-y-2 py-1">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  )
}

export function HomeSkeleton() {
  return (
    <div className="main-container py-4" role="status" aria-live="polite">
      <span className="sr-only">লোড হচ্ছে...</span>
      <Skeleton className="h-[78px] w-full rounded-none border border-dashed border-gray-200 bg-transparent dark:border-gray-800 sm:h-[120px]" />
      <div className="mt-3 flex items-center gap-3">
        <Skeleton className="h-7 w-7 rounded-full" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-5 flex-1" />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <StoryRowSkeleton key={index} />
          ))}
        </div>
        <div className="lg:col-span-6">
          <Skeleton className="aspect-video w-full" />
          <Skeleton className="mt-4 h-7 w-4/5" />
          <Skeleton className="mt-2 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-11/12" />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
        <div className="space-y-4 lg:col-span-3">
          <Skeleton className="hidden h-[250px] w-full lg:block" />
          <StoryRowSkeleton />
          <StoryRowSkeleton />
        </div>
      </div>
    </div>
  )
}

export function ArticleSkeleton() {
  return (
    <div className="main-container-inner py-5" role="status" aria-live="polite">
      <span className="sr-only">লোড হচ্ছে...</span>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-4 h-9 w-11/12" />
          <Skeleton className="mt-2 h-9 w-4/5" />
          <div className="mt-4 flex gap-3">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-20" />
          </div>
          <Skeleton className="mt-5 aspect-video w-full" />
          <div className="mt-6 space-y-3">
            {Array.from({ length: 10 }).map((_, index) => (
              <Skeleton key={index} className={`h-4 ${index % 3 === 2 ? 'w-10/12' : 'w-full'}`} />
            ))}
          </div>
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-12 w-full" />
          <div className="mt-4 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SidebarStorySkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function TopicSkeleton() {
  return (
    <div className="main-container-inner py-2.5" role="status" aria-live="polite">
      <span className="sr-only">লোড হচ্ছে...</span>
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-2 h-[2px] w-full rounded-none" />
      <div className="mt-3 grid grid-cols-12 gap-2.5">
        <div className="col-span-12 lg:col-span-8">
          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-12 lg:col-span-6">
              <Skeleton className="aspect-video w-full" />
              <Skeleton className="mt-3 h-7 w-4/5" />
              <Skeleton className="mt-2 h-4 w-full" />
            </div>
            <div className="col-span-12 grid grid-cols-2 gap-2.5 lg:col-span-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-3/4" />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-48 w-full" />
            ))}
          </div>
        </div>
        <div className="col-span-12 mt-4 lg:col-span-4 lg:mt-0">
          <Skeleton className="h-12 w-full" />
          <div className="mt-4 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SidebarStorySkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SearchSkeleton() {
  return (
    <div className="main-container-inner py-8" role="status" aria-live="polite">
      <span className="sr-only">লোড হচ্ছে...</span>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-4 h-12 w-full rounded-full" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <StoryRowSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="main-container-inner py-8" role="status" aria-live="polite">
      <span className="sr-only">লোড হচ্ছে...</span>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-4 h-9 w-2/3" />
      <Skeleton className="mt-2 h-4 w-1/3" />
      <Skeleton className="mt-6 h-px w-full rounded-none" />
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
        <Skeleton className="aspect-video w-full md:col-span-2" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className={`h-4 ${index % 3 === 2 ? 'w-10/12' : 'w-full'}`} />
        ))}
      </div>
    </div>
  )
}
