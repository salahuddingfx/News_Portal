'use client'

interface FontControlsProps {
  onIncrease: () => void
  onDecrease: () => void
}

export function FontControls({ onIncrease, onDecrease }: FontControlsProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onIncrease}
        className="w-9 h-9 min-w-[40px] rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 flex items-center justify-center text-sm font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        aria-label="ফন্ট বড় করুন"
        title="ফন্ট বড় করুন"
      >
        অ+
      </button>
      <button
        onClick={onDecrease}
        className="w-9 h-9 min-w-[40px] rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 flex items-center justify-center text-sm font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        aria-label="ফন্ট ছোট করুন"
        title="ফন্ট ছোট করুন"
      >
        অ-
      </button>
    </div>
  )
}
