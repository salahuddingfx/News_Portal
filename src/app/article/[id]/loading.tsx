export default function ArticleLoading() {
  return (
    <div className="main-container-inner grid grid-cols-12 gap-x-2.5 py-4 animate-pulse" aria-busy="true" aria-label="খবর লোড হচ্ছে">
      <div className="col-span-12 lg:col-span-7 xl:col-span-8 space-y-4">
        <div className="h-8 w-5/6 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-4 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="w-full aspect-video rounded bg-gray-200 dark:bg-gray-800" />
        <div className="space-y-2.5 pt-2">
          <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-11/12 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-4/5 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>
      <div className="col-span-12 lg:col-span-5 xl:col-span-4 space-y-3 mt-6 lg:mt-0">
        {[0, 1, 2, 3, 4, 5].map((i) => (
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
  )
}
