import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center py-20">
      <div className="text-center">
        <h1 className="text-7xl font-bold text-[#D12026] mb-4">৪০৪</h1>
        <h2 className="text-2xl font-bold text-black dark:text-white mb-4">
          পৃষ্ঠাটি পাওয়া যায়নি
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md">
          দুঃখিত, আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি বিদ্যমান নেই বা সরিয়ে ফেলা হয়েছে।
        </p>
        <Link href="/" className="btn-primary">
          হোমে ফিরে যান
        </Link>
      </div>
    </div>
  )
}
