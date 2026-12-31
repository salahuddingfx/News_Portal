'use client'

import Image from 'next/image'
import Link from 'next/link'
import { SocialIcon } from './SocialIcons'
import { useSiteSettings } from './SettingsProvider'
import { NewsletterForm } from './NewsletterForm'

function ContactBlock() {
  const { contact } = useSiteSettings()
  return (
    <div className="flex flex-col items-start justify-between space-y-5 max-lg:space-y-2">
      <div className="flex items-center justify-center gap-x-3">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
          <path
            fillRule="evenodd"
            d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z"
            clipRule="evenodd"
          />
        </svg>
        <address className="not-italic text-sm leading-[22.4px]">{contact.address}</address>
      </div>

      {contact.phone && (
        <div className="flex items-center justify-center gap-x-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path
              fillRule="evenodd"
              d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 006.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z"
              clipRule="evenodd"
            />
          </svg>
          <a href={`tel:${contact.phone}`} className="text-sm hover:text-[#D12026] transition-colors">
            {contact.phone}
          </a>
        </div>
      )}

      {contact.email && (
        <div className="flex items-center justify-center gap-x-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" />
            <path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" />
          </svg>
          <a href={`mailto:${contact.email}`} className="text-sm hover:text-[#D12026] transition-colors break-all">
            {contact.email}
          </a>
        </div>
      )}

      {contact.facebook && (
        <div className="flex items-center justify-center gap-x-3">
          <SocialIcon name="facebook" className="w-5 h-5 shrink-0" />
          <a
            href={contact.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm hover:text-[#D12026] transition-colors"
          >
            ফেসবুক পেজ
          </a>
        </div>
      )}
    </div>
  )
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
function toBnYear(year: number) {
  return String(year).replace(/\d/g, (d) => BN_DIGITS[Number(d)])
}

export function Footer() {
  const { brand, editors, importantLinks, social } = useSiteSettings()
  const currentYear = new Date().getFullYear()
  const copyrightYear = currentYear > 2026 ? `২০২৬–${toBnYear(currentYear)}` : '২০২৬'

  return (
    <footer
      id="site-footer"
      data-developed-by="Salah Uddin Kader"
      className="bg-[#F9F9F9] dark:bg-[#0e0e0e] dark:text-white"
    >
      <div className="py-7 max-sm:py-0 main-container">
        <div className="grid grid-cols-3 max-sm:grid-cols-1 gap-x-5 max-lg:grid-cols-2">
          {/* Editors + social */}
          <div className="mt-1">
            <div className="flex flex-col justify-center items-center gap-y-2">
              <Image
                src={brand.logoLight}
                alt={brand.siteName}
                width={160}
                height={56}
                className="h-14 w-auto dark:hidden"
              />
              <Image
                src={brand.logoDark}
                alt={brand.siteName}
                width={160}
                height={56}
                className="hidden h-14 w-auto dark:block"
              />
              <p className="text-sm font-semibold text-center">{brand.tagline}</p>
              <p className="text-xs text-center text-gray-500 dark:text-gray-400">{brand.siteNameBn}</p>
              {editors.map((editor, index) => (
                <p key={`${editor.name}-${index}`} className="text-[1rem] font-semibold text-center">
                  {editor.name}: {editor.value}
                </p>
              ))}
              <div className="flex mt-4 gap-3">
                {social.map((item) => (
                  <a
                    key={`${item.name}-${item.href}`}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.name}
                    title={item.name}
                    className="w-9 h-9 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center transition-transform duration-200 hover:scale-110 hover:shadow-md"
                  >
                    <SocialIcon name={item.icon} className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Contact (desktop / tablet) */}
          <div className="flex-1 max-sm:hidden">
            <p className="text-[22px] font-bold">যোগাযোগ</p>
            <div className="h-[3px] bg-gray-300 flex items-center justify-start my-2">
              <div className="h-[3px] w-[30px] bg-orange-700" />
            </div>
            <ContactBlock />
          </div>

          {/* Important links */}
          <div className="flex-1 max-lg:hidden">
            <p className="text-[22px] font-bold">দরকারি লিংক</p>
            <div className="h-[3px] bg-gray-300 flex items-center justify-start my-2">
              <div className="h-[3px] w-[30px] bg-orange-700" />
            </div>
            <div className="grid grid-cols-1">
              {importantLinks.map((link, index) => (
                <Link
                  key={`${link.name}-${index}`}
                  href={link.href}
                  className="text-black dark:text-white text-[1rem] hover:text-[#D12026] hover:translate-x-0.5 transition-all py-0.5"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact (mobile) */}
          <div className="flex-1 mt-2.5 sm:hidden">
            <div className="my-3">
              <p className="text-[20px] font-bold">যোগাযোগ</p>
              <div className="h-[3px] bg-gray-300 flex items-center justify-start mt-1.5 mb-2.5">
                <div className="h-[3px] w-[30px] bg-orange-700" />
              </div>
            </div>
            <ContactBlock />
          </div>
        </div>

        <NewsletterForm />

        <div className="border-t border-gray-200 dark:border-gray-800 mt-6 pt-4 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>© {copyrightYear} {brand.siteName}. সর্বস্বত্ব সংরক্ষিত।</p>
          <span className="sr-only">
            Developed by <Link href="/developer">Salah Uddin Kader</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}
