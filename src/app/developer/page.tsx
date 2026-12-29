import type { Metadata } from 'next'
import Image from 'next/image'
import {
  ArrowUpRight,
  Code2,
  Database,
  Facebook,
  Github,
  Globe,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  MessageCircle,
  Phone,
  Server,
  Twitter,
} from 'lucide-react'
import { SITE_NAME } from '@/lib/site'

const DEVELOPER = {
  name: 'Salah Uddin Kader',
  role: 'Full-Stack Developer & Technical Consultant',
  username: 'salahuddingfx',
  email: 'info.salahuddindev@gmail.com',
  phone: '+8801851075537',
  portfolio: 'https://salahuddin.codes',
}

const SOCIALS = [
  { label: 'GitHub', handle: 'salahuddingfx', href: 'https://github.com/salahuddingfx', Icon: Github },
  { label: 'Facebook', handle: 'salahuddingfx', href: 'https://facebook.com/salahuddingfx', Icon: Facebook },
  { label: 'X (Twitter)', handle: 'salahuddingfx', href: 'https://x.com/salahuddingfx', Icon: Twitter },
  { label: 'LinkedIn', handle: 'salahuddingfx', href: 'https://linkedin.com/in/salahuddingfx', Icon: Linkedin },
  { label: 'Instagram', handle: 'salahuddingfx', href: 'https://instagram.com/salahuddingfx', Icon: Instagram },
]

const SKILLS = [
  {
    title: 'Frontend Development',
    description: 'Next.js, React, TypeScript and Tailwind CSS — fast, responsive and SEO-friendly interfaces.',
    Icon: Code2,
  },
  {
    title: 'Backend & API',
    description: 'PHP, Slim Framework, REST APIs, multi-role authentication and data validation.',
    Icon: Server,
  },
  {
    title: 'Database Design',
    description: 'MySQL, data modelling, optimised queries and safe migrations.',
    Icon: Database,
  },
  {
    title: 'CMS & Admin Panel',
    description: 'Custom admin panels, rich text editor, media uploads and role-based permissions.',
    Icon: Layers,
  },
  {
    title: 'Server & Deployment',
    description: 'cPanel, Linux servers, Node.js apps, domains, SSL and production configuration.',
    Icon: Globe,
  },
  {
    title: 'Live Updates & Performance',
    description: 'SSE real-time updates, on-demand ISR revalidation and image optimisation.',
    Icon: MessageCircle,
  },
]

const PROJECT_HIGHLIGHTS = [
  `The complete ${SITE_NAME} website — Next.js frontend, PHP Slim API, React admin panel and MySQL database.`,
  'Real-time content updates (SSE), on-demand ISR revalidation and image optimisation.',
  'Secure admin system — role-based permissions, email password reset, rate limiting and safe uploads.',
]

export const metadata: Metadata = {
  title: `Developer | ${SITE_NAME}`,
  description: `${DEVELOPER.name} (${DEVELOPER.username}) — developer of ${SITE_NAME}. Contact details, portfolio and experience.`,
}

export default function DeveloperPage() {
  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-[#2F343F] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(209,32,38,0.45),transparent_52%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.08),transparent_45%)]" />
        <div className="absolute -right-20 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="absolute -right-6 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full border border-white/10" />

        <div className="main-container relative py-10 sm:py-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-gray-200 backdrop-blur">
                <Code2 className="h-3.5 w-3.5 text-[#ff8b8f]" aria-hidden="true" />
                Developer
              </span>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">{DEVELOPER.name}</h1>
              <p className="mt-2 text-lg font-semibold text-[#ff8b8f]">{DEVELOPER.role}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
                Experienced across multiple technologies and platforms. Skilled at building complete
                web solutions — from design and backend to database and deployment.
              </p>

              <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-gray-200">
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
                  @{DEVELOPER.username}
                </span>
                <a
                  href={DEVELOPER.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 transition-colors hover:border-white/40 hover:bg-white/10"
                >
                  salahuddin.codes
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
                  Bangladesh
                </span>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={DEVELOPER.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D12026] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#b01a1f]"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  View Portfolio
                </a>
                <a
                  href={`mailto:${DEVELOPER.email}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Send Email
                </a>
                <a
                  href={`https://wa.me/${DEVELOPER.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="mx-auto shrink-0 lg:mx-0">
              <div className="relative h-40 w-40 overflow-hidden rounded-3xl border-2 border-white/20 bg-white/5 shadow-2xl sm:h-48 sm:w-48">
                <Image
                  src="/media/developer/salahuddin.jpg"
                  alt={`${DEVELOPER.name} — ${DEVELOPER.role}`}
                  fill
                  priority
                  sizes="(max-width: 640px) 160px, 192px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="main-container py-8 sm:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D12026]">About</p>
            <h2 className="mt-1 text-2xl font-bold text-[#121212] dark:text-white">
              Experience & Expertise
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base">
              I&apos;m Salah Uddin Kader, a multi-technology developer. I have worked for years on
              web applications, content management systems, REST APIs, e-commerce and custom admin
              panels. I pick the right technology for each project and focus on fast, secure and
              scalable solutions.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SKILLS.map(({ title, description, Icon }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D12026]/30 hover:shadow-md dark:border-gray-700 dark:bg-[#181818]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D12026]/10 text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-bold text-[#121212] dark:text-white">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                    {description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D12026]">Work</p>
              <h2 className="mt-1 text-2xl font-bold text-[#121212] dark:text-white">
                My Work at {SITE_NAME}
              </h2>
              <ul className="mt-4 space-y-3">
                {PROJECT_HIGHLIGHTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-xl border border-gray-200 bg-[#F9F9F9] px-4 py-3 text-sm leading-relaxed text-gray-700 dark:border-gray-700 dark:bg-[#1a1a1a] dark:text-gray-300"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D12026] text-[11px] font-bold text-white">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#181818]">
              <h2 className="text-lg font-bold text-[#121212] dark:text-white">Contact</h2>

              <div className="mt-4 space-y-3">
                <a
                  href={`mailto:${DEVELOPER.email}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-sm transition-colors hover:border-[#D12026]/40 hover:bg-[#F9F9F9] dark:border-gray-700 dark:hover:bg-[#202020]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D12026]/10 text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      Email
                    </span>
                    <span className="block break-all font-medium text-[#121212] dark:text-gray-200">
                      {DEVELOPER.email}
                    </span>
                  </span>
                </a>

                <a
                  href={`tel:${DEVELOPER.phone}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-sm transition-colors hover:border-[#D12026]/40 hover:bg-[#F9F9F9] dark:border-gray-700 dark:hover:bg-[#202020]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D12026]/10 text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      Phone
                    </span>
                    <span className="block font-medium text-[#121212] dark:text-gray-200">
                      {DEVELOPER.phone}
                    </span>
                  </span>
                </a>

                <a
                  href={`https://wa.me/${DEVELOPER.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-sm transition-colors hover:border-[#D12026]/40 hover:bg-[#F9F9F9] dark:border-gray-700 dark:hover:bg-[#202020]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D12026]/10 text-[#D12026] dark:bg-[#D12026]/20 dark:text-[#ff8b8f]">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      WhatsApp
                    </span>
                    <span className="block font-medium text-[#121212] dark:text-gray-200">
                      {DEVELOPER.phone}
                    </span>
                  </span>
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#181818]">
              <h2 className="text-lg font-bold text-[#121212] dark:text-white">Socials & Portfolio</h2>
              <div className="mt-4 space-y-2">
                <a
                  href={DEVELOPER.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#D12026] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#b01a1f]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Globe className="h-4 w-4" aria-hidden="true" />
                    salahuddin.codes
                  </span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                {SOCIALS.map(({ label, handle, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-sm transition-colors hover:border-[#D12026]/40 hover:bg-[#F9F9F9] dark:border-gray-700 dark:hover:bg-[#202020]"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-[#121212] dark:text-gray-200">
                      <Icon className="h-4 w-4 text-[#D12026]" aria-hidden="true" />
                      {label}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">@{handle}</span>
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
