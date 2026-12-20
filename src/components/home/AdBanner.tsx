import { AdSlot } from '../AdSlot'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

/** Top banner ad on home/topic/article/location pages (CMS-managed). */
export async function AdBanner() {
  const settings = mergeSettings(await getSiteSettings())

  return (
    <div className="main-container overflow-hidden">
      <div className="flex justify-center items-center w-full h-[78px] dark:bg-inherit sm:h-[120px]">
        <AdSlot
          ad={settings.ads.banner}
          className="w-full max-w-[970px] h-[56px] sm:h-[90px] overflow-hidden text-gray-400 dark:text-gray-500 text-xs sm:text-sm"
          placeholderClassName="w-full max-w-[970px] h-[56px] border border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center text-gray-400 dark:text-gray-500 text-xs sm:h-[90px] sm:text-sm"
        />
      </div>
    </div>
  )
}
