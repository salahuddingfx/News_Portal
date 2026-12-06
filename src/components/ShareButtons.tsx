'use client'

import { Share2, Mail } from 'lucide-react'

interface ShareButtonsProps {
  url: string
  title: string
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
  const shareUrl = encodeURIComponent(url)
  const shareText = encodeURIComponent(title)

  return (
    <div className="flex items-center gap-4">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="p-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        aria-label="ফেসবুকে শেয়ার করুন"
      >
        <Share2 className="w-5 h-5" />
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="p-2 rounded-full bg-[#1DA1F2] text-white hover:bg-[#0d8dd2] transition-colors"
        aria-label="টুইটারে শেয়ার করুন"
      >
        <Share2 className="w-5 h-5" />
      </a>
      <a
        href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="p-2 rounded-full bg-[#25D366] text-white hover:bg-[#20ba5a] transition-colors"
        aria-label="ওয়াটসঅ্যাপে শেয়ার করুন"
      >
        <Share2 className="w-5 h-5" />
      </a>
      <a
        href={`mailto:?subject=${shareText}&body=${shareUrl}`}
        className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-black dark:text-white hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        aria-label="ইমেইলের মাধ্যমে শেয়ার করুন"
      >
        <Mail className="w-5 h-5" />
      </a>
    </div>
  )
}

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
        aria-label="ফন্ট বড় করুন"
        title="ফন্ট বড় করুন"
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
