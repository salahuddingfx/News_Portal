import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ScrollToTop } from '@/components/ScrollToTop'
import { VisitorTracker } from '@/components/VisitorTracker'
import LiveUpdates from '@/components/LiveUpdates'
import { DevToolsGuard } from '@/components/DevToolsGuard'
import { SettingsProvider } from '@/components/SettingsProvider'
import { SITE_URL, SITE_DESCRIPTION } from '@/lib/site'
import { getHeadlines } from '@/lib/wp'
import { getSiteSettings, mergeSettings } from '@/lib/cmsSettings'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export async function generateMetadata(): Promise<Metadata> {
  const settings = mergeSettings(await getSiteSettings())
  const { siteName, siteNameBn } = settings.brand

  return {
    metadataBase: new URL(SITE_URL),
    authors: [{ name: 'Salah Uddin Kader' }],
    creator: 'Salah Uddin Kader',
    title: `${siteName} | ${siteNameBn}: আজকের খবর, সর্বশেষ খবর, ব্রেকিং নিউজ`,
    description: SITE_DESCRIPTION,
    applicationName: siteName,
    openGraph: {
      title: `${siteName} | ${siteNameBn}`,
      description: SITE_DESCRIPTION,
      type: 'website',
      siteName,
      locale: 'bn_BD',
      url: SITE_URL,
      images: [
        {
          url: '/media/focus-og.png',
          width: 1200,
          height: 630,
          alt: siteName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${siteName} | ${siteNameBn}`,
      description: SITE_DESCRIPTION,
      images: ['/media/focus-og.png'],
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#2F343F',
}

/**
 * Public SSE stream URL derived from the runtime CMS_API_URL. Computing it on
 * the server keeps production builds free of any baked localhost/dev URL.
 */
function cmsEventsUrl(): string {
  const api = (process.env.CMS_API_URL || '').trim().replace(/\/+$/, '')
  if (!api) return ''
  try {
    return `${new URL(api).origin}/api/events`
  } catch {
    return ''
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const headlines = await getHeadlines(5)
  const settings = await getSiteSettings()
  const eventsUrl = cmsEventsUrl()

  return (
    <html lang="bn" className="scroll-smooth" suppressHydrationWarning>
      <body
        className={`${inter.variable} font-sans antialiased bg-white dark:bg-[#121212] text-black dark:text-white transition-colors duration-300`}
        suppressHydrationWarning
      >
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(t);r.style.colorScheme=t}catch(e){}})();`,
          }}
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[1000] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#D12026] focus:shadow-lg dark:focus:bg-[#121212]"
        >
          মূল কন্টেন্টে যান
        </a>
        <SettingsProvider settings={settings}>
          <Header headlines={headlines} />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </SettingsProvider>
        <ScrollToTop />
        <VisitorTracker />
        <LiveUpdates url={eventsUrl} />
        <DevToolsGuard />
      </body>
    </html>
  )
}
