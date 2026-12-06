import type { Metadata } from 'next'
import { ConverterClient } from '@/components/ConverterClient'
import { SITE_NAME } from '@/lib/site'

export const metadata: Metadata = {
  title: `বিজয় টু ইউনিকোড কনভার্টার | ${SITE_NAME}`,
  description:
    'বিজয় (Bijoy) থেকে ইউনিকোড (Unicode) এবং ইউনিকোড থেকে বিজয় ফন্টে বাংলা টেক্সট কনভার্ট করুন সহজে, বিনামূল্যে।',
}

export default function ConverterPage() {
  return <ConverterClient />
}
