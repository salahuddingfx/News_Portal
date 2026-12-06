'use client'

import { useState, type CSSProperties } from 'react'
import { Facebook, Twitter, Link2, MessageCircle, Check } from 'lucide-react'
import type { ArticleDetail } from '@/lib/articleData'
import { SITE_FACEBOOK, SITE_URL } from '@/lib/site'

export function ArticleContent({ article }: { article: ArticleDetail }) {
  const [fontSize, setFontSize] = useState(1.2)
  const [copied, setCopied] = useState(false)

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

          <span className="text-[1rem] font-bold dark:text-white">
            {article.authorUrl ? (
              <a href={article.authorUrl} className="text-[#D12026] hover:underline">
                {article.author}
              </a>
            ) : (
              article.author
            )}
          </span>

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2">
            <span className="text-[1rem] text-gray-700 dark:text-gray-300">
              প্রকাশিত: {article.published}
            </span>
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
            <figure>
              <div className="w-full aspect-video">
                <img
                  src={article.image}
                  alt={article.alt}
                  className="w-full h-full object-cover rounded"
                />
              </div>
              {article.caption && (
                <figcaption className="flex items-center justify-center gap-3 mt-1 mb-4 text-sm text-gray-600 dark:text-gray-400">
                  {article.caption}
                </figcaption>
              )}
            </figure>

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
                    href={SITE_FACEBOOK}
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
                    href={`/topic/${encodeURIComponent(tag)}`}
                    className="bg-[#e8e8e9] dark:bg-slate-500 rounded-[5px] py-1 px-3 text-[15px] hover:drop-shadow-md transition-all"
                  >
                    {tag}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
