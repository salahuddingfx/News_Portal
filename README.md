# The Focus Cox's Bazar

**The Home of Meaningful News** — a Bengali news portal for Cox's Bazar and beyond.

- Website: https://focuscoxsbazar.com
- Admin panel: https://admin.focuscoxsbazar.com
- API: https://api.focuscoxsbazar.com
- Editor & Publisher: এইচএম ফরিদুল আলম শাহীন
- Facebook: https://www.facebook.com/profile.php?id=61592006015417
- License: [Proprietary — All Rights Reserved](LICENSE)

## Architecture

| Part | Path | Stack |
| --- | --- | --- |
| Public news site | `src/`, `public/` | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| API + CMS | `backend/` | PHP 7.4+, Slim 4, MySQL (PDO) |
| Admin panel | `admin/` | React 18 + Vite + TypeScript (`admin/dist` is committed) |

The public site reads content through `src/lib/wp.ts`: **custom CMS → legacy
WordPress REST API → bundled static data**, so it never hard-fails if one
source is unavailable. The CMS manages posts, categories, site settings
(brand, nav, footer, contact, about, career, videos, ads, team), users/roles
(RBAC), contact messages, career applications and visitor analytics. Live
updates use Server-Sent Events (`GET /api/events`, `GET /api/admin/events`) so
the site and admin refresh event-wise as soon as content/settings change.

Admin UI highlights: modern floating rounded sidebar (sticky on desktop, off-canvas drawer on mobile), glassy topbar with date + account menu (profile and logout), Lucide icon controls throughout (no text emoji), floating-label outlined inputs across every form (label sits inside, floats to the border on focus/fill), custom Bengali WYSIWYG editor, custom date/time picker, custom checkboxes, drag-free uploaders with progress and 20 MB image limit, remember-me login with reload-resilient sessions (transient errors show a retry card instead of logging out), email-based forgot-password reset flow, profile photo uploads for every user (topbar/menu/list avatars), and a branded animated login background (drifting red/slate gradient blobs + dot grid, reduced-motion aware).

## Features

- Bengali RTL-friendly typography (SolaimanLipi) and Focus red (`#D12026`) theme.
- News sections: প্রচ্ছদ, কক্সবাজার (9 upazilas), চট্টগ্রাম, জাতীয়, আন্তর্জাতিক,
  রাজনীতি, জলবায়ু ও পরিবেশ, শিক্ষা, খেলাধুলা, বিনোদন and আরও.
- Article pages with reading progress/time, share buttons, related stories and
  previous/next navigation.
- Location finder (বিভাগ → জেলা → উপজেলা) with `/location`, search, category
  pages, team profiles, about/contact/career and static pages.
- Light/dark theme toggle, headless notifications panel, scroll-progress button.
- Custom branded scrollbars (horizontal + vertical, light/dark) across the public site and admin panel.
- Admin dashboard with branded Recharts analytics: balanced 4+5 grouped stat rows (responsive 2-col cards on phones), equal-height hot posts/topics panels, gradient area/bar charts, custom tooltips, Bengali axis ticks, ranked topic bars and location breakdown (7/14/30 days).
- Contact form (`/contact`) with spam/rate limits, saved to a CMS inbox in admin (`/messages`).
- Career page (`/career`) with job openings, an application form and required PDF CV upload (max 5 MB, stored privately outside the web root); applications are managed in admin (`/applications`) with CV download and status updates.
- About and Career page content is editable from admin settings; admin panel uses clean URLs (`/dashboard`, `/settings/brand`, …) with an Apache `.htaccess` fallback.
- Hardening: rate limits on login, password reset, contact/career forms, visits and admin API; security headers; SVG upload validation; CORS limited to the admin origin.

## Local development

Requirements: Node.js 18+, PHP 7.4+ with PDO MySQL, MySQL/MariaDB.

### Public site

```bash
npm install
npm run dev
```

Open http://localhost:3000. To read from the local CMS, put this in
`.env.local`:

```
CMS_API_URL=http://127.0.0.1:8080/api
```

Without it, the site falls back to WordPress/static data.

### Backend API + database

```bash
cd backend
composer install
mysql -uroot -p -e "CREATE DATABASE focus_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -uroot -p focus_cms < sql/schema.sql
php bin/create-admin.php admin YOUR_PASSWORD
php bin/seed-settings.php          # optional: seed default site settings
php -d upload_max_filesize=20M -d post_max_size=24M -S 127.0.0.1:8080 -t public public/router.php
```

Full backend, migration and shared-hosting instructions:
[`backend/README.md`](backend/README.md).

### Admin panel

```bash
cd admin
npm install
npm run dev     # http://localhost:5173, proxies /api and /uploads to :8080
npm run build   # tsc + vite build → admin/dist
```

Log in with the admin account created above. `admin/dist` is committed and
served from a separate admin subdomain in production.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `CMS_API_URL` | Next.js (server) | Base URL of the PHP API, e.g. `https://api.focuscoxsbazar.com/api` |
| `NEXT_PUBLIC_CMS_EVENTS_URL` | Next.js (client) | Public SSE stream URL, default local `http://127.0.0.1:8080/api/events` / production `https://api.focuscoxsbazar.com/api/events` |
| `REVALIDATE_SECRET` | Next.js (server) | Shared secret for the backend's `POST /api/revalidate` on-demand ISR hook |
| `WP_API_URL` | Next.js (server) | Optional legacy WordPress REST fallback |
| `VITE_API_URL` | Admin build | API origin, default `https://api.focuscoxsbazar.com` (localhost builds use the Vite proxy) |
| `VITE_SITE_URL` | Admin build | Public site origin used to resolve `/media/…` images |
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS` | `backend/.env` | Database connection |
| `APP_BASE_URL`, `ADMIN_URL`, `CORS_ORIGIN` | `backend/.env` | Public API origin, admin redirect target and allowed browser origin |
| `MAIL_DRIVER`, `MAIL_FROM`, `MAIL_FROM_NAME` | `backend/.env` | Password-reset mail: `mail` (default) or `log` for local dev (`backend/storage/mail.log`) |
| `SITE_REVALIDATE_URL`, `SITE_REVALIDATE_SECRET` | `backend/.env` | Optional on-demand ISR webhook called after post/category/settings events (matches Next `REVALIDATE_SECRET`) |
| `SSE_MAX_SECONDS` | `backend/.env` | Max lifetime of one SSE stream in seconds (default 20; clients reconnect automatically) |
| `SETUP_KEY` | `backend/.env` | Optional secret that enables the one-time browser installer at `/setup.php?key=…`; leave unset to keep it disabled (delete `setup.php` after setup) |
| `SETUP_ADMIN_USERNAME`, `SETUP_ADMIN_PASSWORD`, `SETUP_ADMIN_DISPLAY`, `SETUP_ADMIN_EMAIL` | `backend/.env` | Admin account used by the installer's auto action |
| `APP_DEBUG` | `backend/.env` | `1` shows API error details (local dev only; production keeps generic errors) |

Copy `.env.example` for the public site and `backend/.env.example` for the API.
See [`AGENTS.md`](AGENTS.md) for detailed project conventions and design
tokens, [`DEPLOYMENT.md`](DEPLOYMENT.md) for the cPanel drag-and-drop steps,
and [`backend/README.md`](backend/README.md) for API/deployment docs.

## Deployment

- **Public site:** Vercel or any Node.js host (Next.js preset, build `npm run build`). Set
  `CMS_API_URL` to the public API URL.
- **Backend:** shared hosting/cPanel with the `backend/public` document root;
  configure `.env`, then either run the CLI schema/migrations listed in
  `backend/README.md` or open `/setup.php?key=…` in a browser (no terminal).
  Uploads live in `backend/public/uploads/`; PDF CVs live in the private
  `backend/storage/cvs/`. Delete `backend/public/setup.php` after setup.
- **Admin panel:** upload the contents of `admin/dist/` (including the hidden
  `.htaccess`) to the admin subdomain's docroot. Rebuild with
  `cd admin && npm run build` after admin changes.

Step-by-step shared-hosting upload map and `.env` checklist:
[`DEPLOYMENT.md`](DEPLOYMENT.md).

## Contributing & community

- [Contributing guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md) (Contributor Covenant v2.1)
- [Security policy](SECURITY.md) — report vulnerabilities privately to
  info@focuscoxsbazar.com
- Issue templates and PR template under `.github/`

## License

[Proprietary — All Rights Reserved](LICENSE) © 2026-2027 The Focus Cox's Bazar
