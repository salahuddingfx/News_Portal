'use client'

import { useMemo, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Facebook, Twitter, Link2, MessageCircle, Check } from 'lucide-react'
import type { ArticleDetail } from '@/lib/articleData'
import { SITE_FACEBOOK, SITE_URL } from '@/lib/site'
import { useSiteSettings } from '@/components/SettingsProvider'
import { estimateReadingMinutes, toBnNumber } from '@/lib/readingTime'
import { ArticleImageSlider, type SlideImage } from './ArticleImageSlider'

function collectArticleImages(leadSrc: string, leadAlt: string, bodyHtml: string): SlideImage[] {
  const list: SlideImage[] = []
  const seen = new Set<string>()
  const push = (src: string, alt: string) => {
    const clean = src.trim()
    if (!clean || seen.has(clean)) return
    seen.add(clean)
    list.push({ src: clean, alt: alt.trim() || leadAlt })
  }
  if (leadSrc) push(leadSrc, leadAlt)
  const imgRe = /<img\b[^>]*>/gi
  let match: RegExpExecArray | null
  while ((match = imgRe.exec(bodyHtml)) !== null) {
    const tag = match[0]
    const srcMatch = /\bsrc=(["'])([^"']+)\1/i.exec(tag)
    if (!srcMatch) continue
    const altMatch = /\balt=(["'])([^"']*)\1/i.exec(tag)
    push(srcMatch[2], altMatch ? altMatch[2] : leadAlt)
  }
  return list
}

export function ArticleContent({ article }: { article: ArticleDetail }) {
  const { brand } = useSiteSettings()
  const facebookUrl = brand.facebook || SITE_FACEBOOK
  const [fontSize, setFontSize] = useState(1.2)
  const [copied, setCopied] = useState(false)
  const { team } = useSiteSettings()
  const readingMinutes = useMemo(() => estimateReadingMinutes(article.body), [article.body])
  const slideImages = useMemo(
    () => collectArticleImages(article.image, article.alt, article.body),
    [article.image, article.alt, article.body]
  )
  const authorMember = useMemo(() => {
    const target = article.author.trim()
    if (!target) return null
    for (const group of team) {
      const found = group.members.find((m) => m.name.trim() === target)
      if (found) return found
    }
    return null
  }, [team, article.author])

  const url = `${SITE_URL}/article/${article.id}`
  const enc = encodeURIComponent(url)
  const txt = encodeURIComponent(article.title)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  return (
    <div className="content-section">
      <div>
        <div className="flex flex-col justify-between gap-1 mt-0">
          <div className="w-full">
            <h1 className="story-title mt-0 dark:text-white">{article.title}</h1>
          </div>

          {authorMember ? (
            <div className="my-0.5 flex items-center gap-2">
              {authorMember.image && (
                <Image
                  src={authorMember.image}
                  alt={authorMember.name}
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-full object-cover object-top ring-1 ring-gray-200 dark:ring-gray-700"
                />
              )}
              <div className="flex flex-wrap items-baseline gap-x-1.5 min-w-0 text-sm">
                {authorMember.slug ? (
                  <Link
                    href={`/team/${encodeURIComponent(authorMember.slug)}`}
                    className="font-bold text-[#D12026] hover:underline"
                  >
                    {authorMember.name}
                  </Link>
                ) : (
                  <span className="font-bold dark:text-white">{authorMember.name}</span>
                )}
                {authorMember.role && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">· {authorMember.role}</span>
                )}
              </div>
            </div>
          ) : (
            <span className="text-[1rem] font-bold dark:text-white">
              {article.authorUrl ? (
                <a href={article.authorUrl} className="text-[#D12026] hover:underline">
                  {article.author}
                </a>
              ) : (
                article.author
              )}
            </span>
          )}

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[1rem] text-gray-700 dark:text-gray-300">
              <span>প্রকাশিত: {article.published}</span>
              <span className="hidden h-1 w-1 rounded-full bg-gray-400 sm:block" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5">
                পড়ার সময়: {toBnNumber(readingMinutes)} মিনিট
              </span>
            </div>
            <div className="flex flex-col md:flex-row lg:flex-col items-start lg:items-end justify-end gap-2">
              <p className="text-[1.125rem] max-md:hidden mr-2 text-right dark:text-white">শেয়ার করুন:</p>
              <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                <button
                  onClick={() => setFontSize((s) => Math.max(0.8, +(s - 0.1).toFixed(1)))}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 flex items-center justify-center text-sm font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  aria-label="ফন্ট ছোট করুন"
                  title="ফন্ট ছোট করুন"
                >
                  অ-
                </button>
                <button
                  onClick={() => setFontSize((s) => Math.min(2, +(s + 0.1).toFixed(1)))}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 flex items-center justify-center text-sm font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  aria-label="ফন্ট বড় করুন"
                  title="ফন্ট বড় করুন"
                >
                  অ+
                </button>
                <span className="w-px h-8 bg-gray-200 dark:bg-gray-700 mx-1" />
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                  aria-label="ফেসবুকে শেয়ার করুন"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?text=${txt}&url=${enc}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                  aria-label="এক্সে শেয়ার করুন"
                >
                  <Twitter className="w-4 h-4" />
                </a>
                <a
                  href={`https://wa.me/?text=${txt}%20${enc}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                  aria-label="হোয়াটসঅ্যাপে শেয়ার করুন"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <button
                  onClick={copy}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  aria-label="লিংক কপি করুন"
                  title="লিংক কপি করুন"
                >
                  {copied ? <Check className="w-4 h-4 text-green-600" /> : <Link2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="py-2 max-md:pt-0">
            <ArticleImageSlider images={slideImages} caption={article.caption} />

            <article
              className="storyDetailFont custom-a-tag pTagGap dark:text-white"
              style={{ '--dm-article-font-size': `${fontSize}rem` } as CSSProperties}
              dangerouslySetInnerHTML={{ __html: article.body }}
            />

            <div className="no-print border-dashed hover:border-blue-500 transition-colors duration-300 border-2 border-gray-300 dark:border-gray-700 rounded-lg px-4 py-2 bg-white/60 dark:bg-slate-900/40 my-6">
              <div className="flex flex-wrap items-center justify-center md:gap-6 gap-3">
                <p className="text-[1.05rem] md:text-xl font-semibold min-w-0">আপডেট পেতে ফলো করুন</p>
                <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="ফেসবুক"
                    className="w-10 h-10 rounded-md bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Facebook className="w-5 h-5" />
                  </a>
                  <a
                    href={SITE_URL}
                    target="_blank"
                    rel="noreferrer"
                    title="ওয়েবসাইট"
                    className="w-10 h-10 rounded-md bg-[#2F343F] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Link2 className="w-5 h-5" />
                  </a>
                </div>
              </div>
            </div>

            {article.tags.length > 0 && (
              <div className="flex flex-wrap items-center justify-start gap-2 my-10 list-none">
                {article.tags.map((tag) => (
                  <a
                    key={tag}
                    href={`/tag/${encodeURIComponent(tag)}`}
                    className="bg-[#e8e8e9] dark:bg-slate-500 rounded-[5px] py-1 px-3 text-[15px] hover:drop-shadow-md transition-all"
                  >
                    {tag}
                  </a>
                ))}
              </div>
            )}

            <div className="mt-8 flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/40">
              {authorMember?.image ? (
                <Image
                  src={authorMember.image}
                  alt={authorMember.name}
                  width={56}
                  height={56}
                  className="h-14 w-14 shrink-0 rounded-full object-cover object-top ring-2 ring-[#D12026]/20"
                />
              ) : (
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D12026] text-xl font-bold text-white"
                  aria-hidden="true"
                >
                  {article.author.trim().charAt(0) || 'ফ'}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    লেখক
                  </p>
                  {authorMember?.role && (
                    <span className="rounded-full bg-[#D12026]/10 px-2 py-0.5 text-[11px] font-semibold text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]">
                      {authorMember.role}
                    </span>
                  )}
                </div>
                {authorMember?.slug ? (
                  <Link
                    href={`/team/${encodeURIComponent(authorMember.slug)}`}
                    className="mt-0.5 inline-block font-bold text-[#D12026] hover:underline dark:text-[#ff7a7e]"
                  >
                    {authorMember.name}
                  </Link>
                ) : article.authorUrl ? (
                  <a
                    href={article.authorUrl}
                    className="mt-0.5 inline-block font-bold text-[#D12026] hover:underline dark:text-[#ff7a7e]"
                  >
                    {article.author}
                  </a>
                ) : (
                  <p className="mt-0.5 font-bold text-[#121212] dark:text-white">{article.author}</p>
                )}
                <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                  {authorMember?.bio || 'কক্সবাজার ও দেশ-বিদেশের নির্ভরযোগ্য সংবাদ পরিবেশনে নিয়োজিত।'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
