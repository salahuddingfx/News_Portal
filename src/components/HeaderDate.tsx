'use client'

import { useEffect, useState } from 'react'

export function HeaderDate() {
  const [dateStr, setDateStr] = useState('')

  useEffect(() => {
    const update = () => {
      const now = new Date()
      const bnDays = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']
      const bnMonths = [
        'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
        'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
      ]
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
      const day = bnDays[now.getDay()]
      const num = now.getDate().toString().split('').map((d) => bnDigits[parseInt(d)]).join('')
      const month = bnMonths[now.getMonth()]
      const year = now.getFullYear().toString().split('').map((d) => bnDigits[parseInt(d)]).join('')
      setDateStr(`${day}, ${num} ${month}, ${year}`)
    }
    update()
    const interval = setInterval(update, 60000)
    return () => clearInterval(interval)
  }, [])

  return (
    <p className="text-center text-[#555555] text-[15px] dark:text-white mt-2">
      {dateStr ? `${dateStr}, কক্সবাজার` : 'কক্সবাজার'}
    </p>
  )
}
