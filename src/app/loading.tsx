export default function Loading() {
  return (
    <div className="main-container py-5 animate-pulse" aria-busy="true" aria-label="লোড হচ্ছে">
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8 space-y-4">
          <div className="w-full aspect-video rounded-lg bg-gray-200 dark:bg-gray-800" />
          <div className="h-6 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <div className="w-full aspect-video rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-4 w-5/6 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            ))}
          </div>
        </div>
        <div className="col-span-12 lg:col-span-4 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex gap-3 items-center">
              <div className="w-24 h-16 rounded bg-gray-200 dark:bg-gray-800 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-full rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
