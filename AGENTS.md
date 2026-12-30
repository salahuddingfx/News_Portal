# AGENTS.md — The Focus Cox's Bazar

## Project

- **Brand:** The Focus Cox's Bazar / কক্সবাজার ফোকাস
- **Tagline:** The Home of Meaningful News
- **Editor & Publisher:** এইচএম ফরিদুল আলম শাহীন
- **Domain:** https://focuscoxsbazar.com
- **Facebook:** https://www.facebook.com/profile.php?id=61592006015417
- **Repo:** https://github.com/salahuddingfx/News_Portal (public)
- **Deployment:** Vercel (Next.js auto-detected; no environment variables required)
- **Local path:** `/home/darkness/dhakamail-clone`
- **License:** MIT (`LICENSE`) — community docs: `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/` templates

This is a rebrand of a Dhaka Mail clone. Preserve the cloned layout and responsive behavior, but replace all Dhaka Mail content and branding with The Focus Cox's Bazar. The home page was approved by the user before the later header changes.

## Stack & commands

- Next.js 14.2 (App Router), React 18, TypeScript, Tailwind CSS 3.3, lucide-react
- Install: `npm install`
- Dev: `npm run dev` → http://localhost:3000
- Build: `npm run build`
- Production: `npm run start`
- Lint: `npm run lint`
- Do not run `next build` while `next dev` is running; they share `.next`.

## Design tokens

- Primary red: `#D12026`
- Desktop nav / dark bar: `#2F343F`
- Footer background: `#F9F9F9`
- Body font: SolaimanLipi, 18px / 26px
- Logos are mode-based and transparent:
  - `public/media/logoLight.png` — light mode
  - `public/media/logoDark.png` — dark mode
- Favicon/OG assets are in `src/app` and `public/media/focus-og.png`.
- Keep the existing header/nav/footer structure, spacing, and responsive behavior. Avoid redesigning unless requested.
- Scrollbars: global custom 10px pill thumb/track in `src/app/globals.css` (light + `html.dark` via CSS vars, thumb hover darkens, active brand red; Firefox fallback inside `@supports not selector(::-webkit-scrollbar)`) and `admin/src/styles.css` (same tokens with admin palette). Intentional hidden bars keep using `.scrollbar-hide` / `.disable-scrollbars`.

## Content & data

- **Custom PHP Slim + MySQL backend is the CMS** (`backend/`, see `backend/README.md`).
  JSON API only — public `/api/posts`, `/api/posts/{id}`, `/api/categories`,
  `/api/headlines`, `/api/settings` + SSE `/api/events`, plus protected
  `/api/admin/*` (Bearer token) for the admin + SSE `/api/admin/events`.
  Live updates: DB outbox `events` (`App\Events`, `bin/migrate-events.php` is
  idempotent), emitted on post/category/settings/user/role/profile/visit
  mutations; bounded streams (`SSE_MAX_SECONDS=20`, heartbeat, `event: close`,
  reconnect with `since`/`Last-Event-ID`); admin SSE is permission-filtered and
  consumed via `fetch()` streaming in `admin/src/live.tsx` (topbar live pill);
  public site uses `src/components/LiveUpdates.tsx` (EventSource → debounced
  `router.refresh()`), and backend POSTs `SITE_REVALIDATE_URL` → Next
  `POST /api/revalidate` (`REVALIDATE_SECRET`) for on-demand ISR.
  Local dev: `cd backend && PHP_CLI_SERVER_WORKERS=6 php -d upload_max_filesize=20M -d post_max_size=24M -S 127.0.0.1:8080 -t public public/router.php`
  (multi-worker so long SSE streams don't block other requests),
  DB `focus_cms`
  (root/`Salah5537` in `backend/.env`), admin login `admin`/`Salah5537` (change it).
  `src/lib/wp.ts` reads `CMS_API_URL` first (e.g. `http://127.0.0.1:8080/api` in
  `.env.local`), falls back to the WordPress REST API, then to the static files below —
  the chain is **CMS → WP → static**, so the site never hard-fails.
- **Admin panel = React + Vite** (`admin/`): Login, Dashboard, খবর CRUD with
  **WYSIWYG rich text editor** (`RichTextEditor.tsx` + `editor.css`: toolbar,
  Ctrl+B/I/U, paragraphs/H2/H3/quote, font size, lists, alignment, custom link
  dialog, inline image upload, fullscreen, HTML source, word count, paste
  sanitizer) and featured image uploader (URL box collapsed behind a toggle),
  ক্যাটাগরি CRUD, ব্যবহারকারী (user manager: create/edit/deactivate/delete,
  password reset, role assignment), রোল ও অনুমতি (RBAC roles with permission
  checkboxes), যোগাযোগ বার্তা (`/messages`) and চাকরির আবেদন (`/applications`)
  inboxes, and **সেটিংস as separate pages**
  (`/settings/brand|nav|footer|contact|videos|ads|team|about|career`)
  inside collapsible sidebar groups (কন্টেন্ট / সেটিংস / অ্যাডমিন, `lucide-react`
  icons). Bengali UI, token in a host-only client-side cookie (remember-me also localStorage; other sessions sessionStorage). Backend enforces permissions per
  endpoint via `App\Rbac` (`backend/src/Rbac.php`, catalog of 10 permissions);
  `GET /api/admin/me` returns `permissions[]`; the SPA hides links and gates routes
  with `RequirePerm`. Seeded roles: admin (system, locked), editor, author;
  existing DBs upgraded with `php bin/migrate-rbac.php`. `npm run dev` serves
  it at `http://localhost:5173/` (proxies `/api` → :8080); `npm run build`
  outputs into `admin/dist/` (committed, so shared hosting needs no Node) which is
  uploaded to the admin subdomain docroot (`https://admin.focuscoxsbazar.com/`)
  and calls the API cross-origin (`VITE_API_URL`, default
  `https://api.focuscoxsbazar.com`; localhost builds hit the proxy instead).
  The API host redirects `/` and `/admin/*` there (`ADMIN_URL`). No PHP views remain.
  Admin URLs are clean (`BrowserRouter`, no `#/`): `/dashboard`, `/login`,
  `/forgot-password`, `/reset-password?token=…`, `/profile`, `/messages`,
  `/applications`, `/settings/<section>`. `admin/public/.htaccess` is the Apache
  SPA fallback (copied into `admin/dist/` by the build; hidden file, must be
  uploaded).
- **Media URLs are host-agnostic**: uploaded files live under
  `backend/public/uploads/` and are stored/returned as root-relative `/uploads/…`
  paths (`backend/src/Media.php`, `bin/migrate-media-urls.php` normalises old
  absolute URLs; post content and settings are normalised on save). The Next site
  resolves `/uploads/…` against the `CMS_API_URL` origin (`src/lib/media.ts`,
  used by `wp.ts`/`cmsSettings.ts` and `next.config.js` remote patterns); the
  admin resolves them via `publicImageUrl()` against its configured API base
  (Vite dev/preview proxies `/api` and `/uploads` to :8080). Image uploads are
  capped at **20 MB** across the admin UI (`admin/src/uploadLimits.ts`, `App\Media::MAX_UPLOAD_MB`,
  `backend/public/.user.ini` sets PHP `upload_max_filesize=20M` / `post_max_size=24M`;
  local `php -S` ignores `.user.ini`, so pass the `-d` flags above). `VITE_SITE_URL` /
  `SITE_URL` configure the public site URL; `VITE_API_URL` / `CMS_API_URL` the
  backend.
- **Admin shell responsive + custom controls:** floating rounded dark sidebar (sticky on desktop, off-canvas drawer on mobile) and glassy topbar; Lucide icons replace text emoji/symbols (uploader, add/reorder/back/external buttons) with no layout changes; every admin input/textarea/select uses the shared `FloatingField` (`admin/src/components/FloatingField.tsx` + `.fl-field` CSS) — label sits inside as placeholder and animates onto the border on focus/fill (selects always floated; `PasswordInput` works inside it); no colliding native placeholders; sticky topbar shows current Bengali
  date and signed-in account button; dropdown opens profile (`/profile`), site
  link and logout. Login page has custom **মনে রাখুন** (remember-me: 30-day
  cookie/token vs session cookie/12h token) and **পাসওয়ার্ড ভুলে গেছেন?** →
  `/forgot-password` (email reset link via `Mailer`, 30-min one-time token) →
  `/reset-password?token=…`. Users have an optional email (profile + user
  manager) and an optional profile photo (`users.avatar`, uploaded via
  `POST /api/admin/upload`, shown in topbar/menu/user list with initial
  fallback; editable from Profile and Users); migrations:
  `bin/migrate-auth-recovery.php`, `bin/migrate-user-avatar.php`; CLI fallback:
  `bin/reset-password.php <username> <new-password>`. Admin token is stored in a
  host-only client-side cookie (plus localStorage if remembered / sessionStorage
  otherwise), sent as Bearer; never shared with the public Next origin. Reloads
  keep the session: `AuthProvider` (`admin/src/auth.tsx`) retries transient
  `/api/admin/me` failures (never logs out on network errors — shows a retry
  card and keeps the token), `request()` has a 12s abort timeout, and
  `LiveProvider` waits for the signed-in user (+ 600ms) before opening the SSE
  stream so page reloads don't race the auth check for a PHP worker. At
  ≤900px the sidebar becomes an off-canvas drawer (hamburger topbar, backdrop,
  scroll lock, Escape close); `.table-wrap` tables and `ListEditor` collapse into
  labeled cards on phones, form grids stack. All date/time inputs use custom
  `DateTimePicker` (Bengali calendar/time popovers; bottom sheet on ≤600px), all
  checkboxes use custom `Checkbox` — no native date/time or checkbox UI. Admin
  favicon is `admin/public/favicon.png`.
- **Site settings are CMS-managed** (`settings` table, seeded by
  `backend/bin/seed-settings.php`): brand/logo, navbar + "আরও" links (add/rename/
  reorder/hide), footer links & socials, contact info, YouTube videos, ad slots
  (banner / home inline / article sidebar ×2 — HTML code or image+link), team
  groups/members (photo + bio). Frontend: `src/lib/cmsSettings.ts`
  (`getSiteSettings()` server-side, `mergeSettings()` over static defaults) and
  `src/components/SettingsProvider.tsx` (`useSiteSettings()` in client components);
  `src/components/AdSlot.tsx` renders ad HTML/image/placeholder. Changes appear
  after ISR revalidation (~2 min). `about` (heading/paragraphs/tagline) and
  `career` (hero title, intro, openings list, apply email, note) are also
  settings keys; `/about` and `/career` render them server-side.
- **Public forms and hardening:** contact form (`src/components/ContactForm.tsx`
  → Next `POST /api/contact` → PHP `POST /api/contact` → `contact_messages`
  table; admin inbox `/messages` guarded by `contact.manage`; optional mail
  notification via `Mailer`) and career applications (`/career` `#apply` form →
  Next `POST /api/career/apply` → PHP multipart; PDF CV required, max 5 MB,
  magic-byte checked, stored privately under `backend/storage/cvs/YYYY/MM/`;
  admin inbox `/applications` with status, CV download and delete). Migrations:
  `bin/migrate-contact-messages.php`, `bin/migrate-job-applications.php`.
  Rate limiting (`App\RateLimit`, table `rate_limits`,
  `bin/migrate-rate-limit.php`): login 15/IP + 8/account per 15 min (cleared on
  success), forgot-password 5/IP per 15 min, visit beacons 60/IP per 10 min,
  admin API 600/IP per min; answers 429 + `Retry-After`. Hardening: Next security
  headers (`next.config.js`), CORS origin falls back to the `ADMIN_URL` origin
  (`Config::corsOrigin()`), SVG uploads rejected if they carry scripts/events,
  API error handler hides traces unless `APP_DEBUG=1`.
- **Browser setup (no terminal):** `backend/public/setup.php` is disabled unless
  `SETUP_KEY` is set in `backend/.env`. Open `/setup.php?key=…` to check DB and
  folders, run `schema.sql` + idempotent migrations, seed settings and
  create/reset the admin (auto action reads `SETUP_ADMIN_USERNAME`,
  `SETUP_ADMIN_PASSWORD`, `SETUP_ADMIN_DISPLAY`, `SETUP_ADMIN_EMAIL`). Delete it
  after setup. `DEPLOYMENT.md` has the cPanel drag-and-drop upload map; `.env`
  values are plain `KEY=value` (quotes and inline comments are not stripped).
- WP content was migrated with `backend/bin/migrate-wp.php` (18 posts, 17 categories,
  `wp_id` keeps `/article/<id>` URLs stable; WP images downloaded to
  `public/media/focus/wp/` so nothing hotlinks). Junk ids still excluded via
  `EXCLUDED_POST_IDS` in `src/lib/wp.ts` (they were never migrated).
- Static data files below are now the final fallback corpus (also used for search/location defaults):
- `src/lib/site.ts`: brand constants, editor, emails, socials.
- `src/lib/articleData.ts`: 18 articles; article IDs are used in `/article/<id>`.
- `src/lib/categoryData.ts`: 17 categories and `BN_TO_SLUG`.
- `src/lib/homeData.ts`: home story collections.
- `src/lib/data.ts`: `NAV_CATEGORIES`, `NAV_MORE`, `TOPIC_DATA`, footer data.
- `src/lib/notificationData.ts`: latest 5 headlines for the header notification panel.
- `src/lib/teamData.ts`: team members with `slug` (drives `/team/[slug]` detail pages) and optional `bio`; bios/photos are placeholders until real data arrives. Shared avatar in `src/components/team/TeamAvatar.tsx`.
- Images: `public/media/focus` (40 local images). Use local images; do not hotlink the live site.
- Source was the Focus Cox's Bazar WordPress REST API; the site now reads live from it (see Content & data). The SSL cert was reissued 2026-12-12 and `https://` works without `-k` — the old TLS-mismatch note is obsolete. Keep using local copies as the fallback corpus; do not hotlink media into new code.

## Routes

- `/` home
- `/article/[id]`
- `/topic/[slug]`
- `/search`
- `/location` — আমার এলাকার খবর (বিভাগ → জেলা → উপজেলা ফিল্টার)
- `/about`, `/contact`, `/team`, `/team/[slug]`, `/career`
- `/converter`
- `/static-page/privacy`, `/static-page/terms`

## Navbar (current)

Top-level: প্রচ্ছদ, কক্সবাজার, চট্টগ্রাম, জাতীয়, আন্তর্জাতিক, রাজনীতি, জলবায়ু ও পরিবেশ, শিক্ষা, খেলাধুলা, বিনোদন, আরও.

- কক্সবাজার dropdown: 9 upazilas — কক্সবাজার সদর, উখিয়া, টেকনাফ, চকরিয়া, রামু, মহেশখালী, কুতুবদিয়া, পেকুয়া, ঈদগাঁও.
- রাজনীতি has no dropdown (plain link to `/topic/রাজনীতি`); `/topic/হাইকোর্ট` still resolves directly if opened.
- More: মেধাবৃত্তি, সব খবর, ফোকাস কক্সবাজার, আমাদের টিম, ক্যারিয়ার, যোগাযোগ.
- `/converter` is hidden from the header and navbar (removed from `NAV_MORE`); the route itself still works via direct URL.
- "চট্টগ্রাম" nav label maps to `/topic/চট্টগ্রাম` → `BN_TO_SLUG` → `CATEGORY_DATA["পার্বত্য-চট্টগ্রাম"]` (category title/meta now say চট্টগ্রাম; old slugs still resolve).
- শিক্ষা/খেলাধুলা/বিনোদন have no dedicated stories yet — their topic pages fall back to `ALL_HOME_STORIES` (existing fallback behavior).
- The category bar is visible at every breakpoint. On mobile it scrolls horizontally; tap the chevron on a category to open the drawer with that category expanded. The latest-headline ticker is shown on `xl+`.
- Active category is highlighted from `usePathname()`; desktop dropdowns also support click/tap and close on outside click/Escape.

## Header features

- `src/components/Header.tsx`: sticky header, search, date, theme toggle, `NotificationBell`, desktop nav/dropdowns, latest ticker.
- `src/components/MobileMenu.tsx`: mobile drawer with nested categories.
- `src/components/NotificationBell.tsx`: bell with a red count badge; opens the latest 5 headlines from `notificationData.ts`. This is an in-site panel, not browser push.
- `src/components/ScrollToTop.tsx`: floating bottom-right button with a circular scroll-progress ring; appears after 320px and smooth-scrolls to the top.
- `src/components/SearchModal.tsx`, `ThemeToggle.tsx`, `Footer.tsx`, `ShareButtons.tsx`, `SocialIcons.tsx`, `FontControls.tsx`.
- `src/components/home/LocationNewsFinder.tsx`: home/reusable division → district → upazila selector; `/location` filters local stories by location metadata.
- `src/lib/locationData.ts`: Bangladesh divisions/districts and Cox's Bazar's 9 upazilas.
- `src/lib/locationNews.ts`: normalises Bengali spellings and ranks location-matched stories.
- `src/components/home/VideoSection.tsx`: home "ভিডিও" section — YouTube grid with click-to-play modal (inline embed); shows an empty state until data is added.
- `src/lib/videoData.ts`: fill `YOUTUBE_CHANNEL_URL` and `VIDEO_DATA` (YouTube video IDs + titles) when the channel is ready; thumbnails load from `i.ytimg.com` (allowed in `next.config.js`).
- `src/components/article/ReadingProgress.tsx`: fixed top reading-progress bar on article pages.
- `src/components/article/ArticleFooter.tsx`: related stories plus previous/next article navigation.
- Article right sidebar uses `lg:sticky` with no internal page scroll; it shows a compact six-item list so the whole panel fits in view while the article column scrolls.
- `src/lib/readingTime.ts`: Bangla reading-time estimate used on article pages.
- Content images use `next/image` with responsive `sizes`; lead/article images use `priority`. Inline WordPress body images remain plain `<img>` inside the stored HTML.

## Editing rules

- Keep visible copy in Bengali where the site is Bengali; the brand name may remain English.
- Do not introduce Dhaka Mail articles, staff, logos, links, or references.
- Do not replace real Focus content with lorem ipsum.
- Use local images and existing design tokens.
- Keep article IDs stable; URLs and share links use `/article/<id>`.
- If adding categories, add `TOPIC_DATA` and ensure `/topic/<encoded Bengali>` resolves.
- Verify desktop and mobile after layout changes.
- Run `npm run build` before pushing/deploying.
- Never commit `node_modules`, `.next`, `.env*`, logs, or local screenshots.
- Privacy/terms are generic placeholders; flag them for legal review before launch.
- Contact emails are placeholders (`info@focuscoxsbazar.com`, `hr@focuscoxsbazar.com`); no phone. The team page (hero title “Focus Cox's Bazar Teams”) links each member card to `/team/[slug]`; detail pages show a placeholder bio until real roster/photos are supplied. Ad slots are placeholders. Replace them when real data is available.

## Deployment

1. Push to `https://github.com/salahuddingfx/News_Portal` (`main`).
2. Import the repo in Vercel; framework preset Next.js; build `npm run build`; install `npm install`.
3. Frontend env: `CMS_API_URL` = public URL of the PHP backend API (e.g. `https://api.focuscoxsbazar.com/api`). `WP_API_URL` optional (legacy fallback; defaults to `https://focuscoxsbazar.com/wp-json/wp/v2`). Without `CMS_API_URL` the site serves WP/static data as before.
4. Backend deploy: upload `backend/` to shared hosting (cPanel), point a subdomain (`api.focuscoxsbazar.com`) docroot at `backend/public`, import `sql/schema.sql` (existing DBs: run `php bin/migrate-auth-recovery.php`, `php bin/migrate-user-avatar.php`, `php bin/migrate-events.php`, `php bin/migrate-contact-messages.php`, `php bin/migrate-job-applications.php`, `php bin/migrate-rate-limit.php` too), fill `backend/.env` (`APP_BASE_URL=https://api.focuscoxsbazar.com`, `ADMIN_URL=https://admin.focuscoxsbazar.com/`, `CORS_ORIGIN=https://admin.focuscoxsbazar.com`, `MAIL_DRIVER=mail`, `MAIL_FROM=no-reply@focuscoxsbazar.com`), run `php bin/create-admin.php admin <password> "Display Name" admin@focuscoxsbazar.com`; optional `SITE_REVALIDATE_URL` / `SITE_REVALIDATE_SECRET` (match Next `REVALIDATE_SECRET`). No terminal? Use `backend/public/setup.php` with `SETUP_KEY` (see `DEPLOYMENT.md`) and delete it after setup — full steps in `backend/README.md`.
5. Admin panel deploy: create an `admin` subdomain (e.g. `admin.focuscoxsbazar.com`) with its own docroot and upload the contents of `admin/dist/` there, including the hidden `.htaccess` SPA fallback (it's committed; rebuild with `cd admin && npm run build` after UI changes — on localhost builds it auto-uses the proxy, no env needed).
6. Add `focuscoxsbazar.com` as the custom domain in Vercel when ready.

## Last verified

- 2026-12-30: **production API fixes (no localhost in bundle) + backend-driven social links** — `LiveUpdates` no longer reads `NEXT_PUBLIC_CMS_EVENTS_URL` or falls back to `127.0.0.1:8080`; root layout computes the SSE URL at runtime from `CMS_API_URL` and passes it as a prop, so production builds never bake localhost into client chunks (the deployed site was hitting localhost and triggering Chrome's local-network permission prompt). Production `nextjs-deploy.zip` now built with `CMS_API_URL=https://api.focuscoxsbazar.com/api` (static pages/HTML use production upload URLs, 0 localhost refs in `.next/static` and prerendered HTML). Social links unified: new `src/lib/url.ts` `normalizeExternalUrl` (prepends `https://` when missing, drops unsafe schemes), `mergeSettings` normalises social hrefs and uses the Facebook entry from `footer.social` as the single source for `contact.facebook`/`brand.facebook` (footer icon + "ফেসবুক পেজ" link + contact page + article follow button all match), and backend `SettingsController::update` normalises social/ad/facebook URLs on save and mirrors the Facebook URL across footer/contact/brand with extra `settings.updated` events. Verified: local API sync test (contact save `facebook.com/synced-page` → all three sections `https://facebook.com/synced-page`, restored), PHP lint, `admin npm run build`, `CMS_API_URL=https://api.focuscoxsbazar.com/api npm run build`, standalone bundle test on :3100 (home/article/contact 200, 0 localhost refs, all rendered Facebook anchors use production social URL), rebuilt `nextjs-deploy.zip`/`backend-deploy.zip`/`admin-deploy.zip`.
- 2026-12-29: **contact inbox, career applications, hardening, clean admin URLs and browser setup** — contact form (`Contact.php`, `ContactController.php`, Next `/api/contact` proxy, admin `/messages` inbox), career applications with private PDF CVs (`Career.php`, `ApplicationController.php`, `/api/career/apply`, `/applications` inbox, `job_applications`), About/Career settings + admin `about`/`career` settings sections, rate limiting (`RateLimit.php`, `rate_limits`, migration) on login/forgot/visits/admin API, hardening (Next security headers, `Config::corsOrigin()`, SVG upload checks, production API error handler), admin clean URLs (`BrowserRouter`, `admin/public/.htaccess` → `dist`), and `backend/public/setup.php` browser installer with `.env` docs (`DEPLOYMENT.md`, `backend/.env.example`). Verified earlier in this session: API e2e for contact/career/rate limits, admin clean-URL navigation in headless Chrome, setup.php install/auto actions, `npm run build` and `admin npm run build` pass. All work pushed as 15 commits (`7300788`..`f1a2e05`).
- 2026-12-22 (8): **admin reload session fix + floating-label inputs** — added
  `admin/src/components/FloatingField.tsx` and wired every admin input/textarea/
  select (login/forgot/reset, posts filters, post form, categories + inline
  edit, users, roles, profile, settings fields, ListEditor, RTE link dialog) to
  floating labels (label inside the empty field, floats onto the border on
  focus/fill; selects always floated; no duplicate card labels on phones;
  reduced-motion respected). Fixed reload logout: `auth.tsx` retries transient
  `/api/admin/me` errors (3 attempts, 401 only redirects, 12s request timeout,
  friendly retry card instead of logout), background profile refresh no longer
  unmounts the shell, and `live.tsx` starts SSE only after auth + 600ms so
  reloads don't starve `/me` on PHP workers. Verified via `admin npm run build`
  + CDP at 1440/390/320: labels centered initially and on blur, float on focus;
  remembered + session-only login both survive reload; 8 rapid reloads load in
  ~0.4–0.8s; blocked-API reload keeps token and shows retry card, recovers on
  retry; every admin route has 0 bad fields/overflow/console errors; screenshots
  reviewed; DB temp tokens/visits/events cleaned; `admin/dist` rebuilt.
- 2026-12-22 (7): **admin icon replacement + 20 MB uploads** — replaced every
  admin UI emoji/symbol-as-icon with `lucide-react` icons: uploader 📷 →
  `ImagePlus` (+ red alignment CSS), external-link `↗` removed (existing icon),
  ListEditor `↑`/`↓` → `ArrowUp`/`ArrowDown` (pill buttons + aria-labels), add
  `+` labels in ListEditor/SettingsSections → `Plus` icon, post-form/profile
  `←` → `ArrowLeft`, image-URL toggle `+`/`−` → `Plus`/`Minus`. Shared
  `admin/src/uploadLimits.ts` (`MAX_UPLOAD_MB = 20`) now drives FileUploader,
  AvatarUploader (was 3 MB) and RichTextEditor (was 5 MB); backend
  `Media::MAX_UPLOAD_MB = 20` enforces it in `UploadController`/`PostController`
  with clear 422 errors; `backend/public/.user.ini` sets PHP 20M/24M limits and
  local dev command uses `-d upload_max_filesize=20M -d post_max_size=24M`.
  Verified: 6 MB upload → 201 via temp PHP server, 21 MB → 422, temp file
  removed; CDP at 1440/390/320 checked all icons render, emoji/arrows absent,
  image-URL toggle/box work, zero overflow/errors; `admin npm run build`
  passes and `admin/dist` rebuilt; DB cleaned.
- 2026-12-22 (6): **modern admin UI + floating sidebar** — `admin/src/styles.css`
  + `Layout.tsx`: floating rounded dark sidebar (sticky `14px` inset on desktop,
  brand logo tile, red-gradient active item, custom scrollbar, off-canvas
  drawer preserved on ≤900px), glassy rounded sticky topbar, refined panels/
  stat cards/buttons/inputs/filters/tables/badges/flash/login cards, icon
  alignment and responsive polish; profile hero title no longer gets the panel
  accent bar. Verified via CDP at 1440/1024/768/390/320 across dashboard, posts,
  post form, categories, users, roles, profile, settings sections, login/forgot:
  sticky sidebar/topbar at 14px while scrolling, drawers open correctly, zero
  horizontal overflow/console/network errors, temp visits/events/tokens
  cleaned; `admin npm run build` passes, `admin/dist` rebuilt.
- 2026-12-22 (5): **dashboard layout polish** — `DashboardPage.tsx` + end of
  `admin/src/styles.css`: 9 stat cards split into two full-width rows
  (`.dash-stats` → 4 content cards + 5 traffic/account cards) so no orphan card
  gap on desktop; 5-card row maps to 3+2 on ≤760px (`span 2`/`span 3` in a
  6-col grid) and 2-col on ≤560px with the last traffic card spanning full
  width; cards min-height 92/86/82 by breakpoint. Hot posts + hot topics panels
  use `.dash-split` with equal stretched heights on desktop and centered topic
  list; mobile falls back to normal stack. Verified with seeded temp traffic at
  1440/1024/768/390/320: rows measured (desktop 4×270px + 5×213px; mobile 2-col
  + full-width last card), panels equal 240px high on desktop, zero overflow/
  console/network errors, screenshots reviewed; temp visits/events/tokens
  cleaned (1 user, 18 posts, 17 categories, 0 visits/tokens); `admin npm run
  build` passes, `admin/dist` rebuilt.
- 2026-12-22 (4): **animated admin login background** — `.login-wrap` in
  `admin/src/styles.css` (shared by login/forgot/reset pages) now has a branded
  animated background: subtle dot-grid layer + light gradient, drifting red
  (brand `#D12026`) and slate (`#2F343F`) radial blobs via transform-animated
  `::before`/`::after`, slow background drift, soft shadow on `.login-card`
  (form/markup untouched, card z-index above layers), `overflow:hidden` and
  `prefers-reduced-motion` disables all animations. Verified in headless Chrome
  at 1440/390/320: animations running (pseudo transforms change over time),
  reduced-motion → none, forgot page shares wrapper, zero overflow/console/
  network errors, screenshots reviewed; `admin npm run build` passes;
  `admin/dist` rebuilt.
- 2026-12-22 (3): **dashboard charts customized** — `admin/src/pages/DashboardPage.tsx`
  + `admin/src/styles.css`: visitor trend area chart with layered red/slate
  gradients, dashed cursor, white-ringed active dots, Bengali numeric axis
  ticks and a brand legend pill; horizontal bar charts (hot posts + locations)
  use per-color horizontal gradients, rounded 18px bars, Bengali value ticks,
  softer grid/cursor; custom tooltip restyled with divider/shadow/tabular
  numbers; hot-topic CSS bars get gradient fill, inset track and gold/silver/
  bronze top-3 rank badges. Verified with seeded temp traffic in headless Chrome
  at 1440/390/320: 3 Recharts charts + 3 topic bars render, tooltip appears,
  zero overflow/console/network errors, screenshots reviewed; temp visits/events/
  tokens cleaned (1 user, 18 posts, 17 categories, 0 visits/tokens); `admin npm run build` passes; `admin/dist` rebuilt.
- 2026-12-22 (2): **custom horizontal + vertical scrollbars everywhere** — public
  site (`src/app/globals.css`) and admin (`admin/src/styles.css`) now share a
  polished 10px pill scrollbar with light/dark-aware track/thumb/hover/active
  (active = brand `#D12026`) and Firefox `scrollbar-color` fallback; intentional
  hidden scrollers (`.scrollbar-hide`, `.disable-scrollbars`, category bar)
  remain hidden. Verified: CSS variables/rules in built Next CSS and admin dist;
  headless Chrome at 1440/390/320 on site home and admin login shows zero
  overflow and zero console/network errors; `admin npm run build` and
  `npm run build` pass.
- 2026-12-22 (1): **SSE live updates (event-wise everything)** — new `events`
  outbox table (`backend/src/Events.php`, `bin/migrate-events.php`, added to
  `schema.sql`), emitted from Post/Category/Settings/User/Role/Auth profile/Visit
  controllers (`visit.created` throttled 4s). Routes `GET /api/events` (public
  content prefixes) and `GET /api/admin/events` (Bearer, permission-filtered
  prefixes). Bounded ~20s streams with retry/heartbeat/`close`; fresh connects
  start at current max id, reconnects catch up via `since`/`Last-Event-ID`.
  Admin `LiveProvider` (`admin/src/live.tsx`) + topbar pill (লাইভ/সংযোগ হচ্ছে…/
  অফলাইন) silently reloads Dashboard/Posts/Categories/Users/Roles/Settings and
  own profile on matching events; public `LiveUpdates` EventSource debounces
  `router.refresh()`; on-demand ISR via backend `SITE_REVALIDATE_URL`/
  `SITE_REVALIDATE_SECRET` → Next `POST /api/revalidate` (`REVALIDATE_SECRET`
  → `revalidatePath('/', 'layout')`). Verified: migration idempotent; PHP API
  streams received post/category/settings/user/role events (public excluded
  visits and admin-only events, unauthenticated admin stream 401, OPTIONS 204);
  revalidate route 401 without/wrong secret, 200 with secret; create/delete post
  via API reflected in Next home within ~2s (then removed); CDP admin desktop
  Posts/Dashboard live create/update/delete + self reload, live pill, zero
  errors, 390/320px no horizontal overflow; public CDP home updated/removed live
  via EventSource; `admin npm run build` and `npm run build` pass; DB cleaned to
  1 user / 18 posts / 17 categories / 0 events / 0 visits / 0 tokens. Pagination
  audit (as-is): public API supports page/per_page but Next fetches single pages
  (topic/location 60, search 40, all-articles 300) with no archive pager UI;
  admin `/api/admin/posts` is hard-capped at 300 with no page/per_page/total and
  no pagination UI anywhere.
- 2026-12-21 (8): **admin user profile photos** — new `users.avatar` column
  (`bin/migrate-user-avatar.php`, idempotent; `schema.sql` updated) storing
  host-agnostic `/uploads/…` paths; `Auth::userFromToken`, `AuthController::profile`
  and `UserController` CRUD now accept/serialize/validate `avatar`; upload
  permission also allows `users.manage`. New admin `UserAvatar` component
  (circular photo with Bengali initial fallback) and `AvatarUploader` (round
  live preview, click/drag-drop upload, progress, remove) used on Profile and
  Users create/edit; avatars shown in topbar, account menu, profile hero and
  user list, including mobile cards. Verified: migration twice; API e2e
  (upload → profile/user avatar set, `/api/admin/me` returns it, invalid avatar
  422, clear, cleanup); CDP desktop + 390/320px upload→save→topbar/menu image
  loaded, remove→initial restored, user created with photo in list/edit preview,
  zero overflow/errors; `admin npm run build` passes; temp user/files/tokens
  cleaned up (1 admin, 18 posts).
- 2026-12-21 (7): **admin remember-me + forgot-password + cookie token storage** —
  login page now has custom **মনে রাখুন** Checkbox (30-day persistent cookie/token
  when checked; session cookie + sessionStorage + 12h token when unchecked;
  token stored in host-only client-side `focus_cms_token` cookie plus
  localStorage/sessionStorage, sent as Bearer; cleared on logout). Added
  **পাসওয়ার্ড ভুলে গেছেন?** → `#/forgot-password` → emailed reset link →
  `#/reset-password?token=…`. Backend: `users.email` + `password_resets` table
  (`bin/migrate-auth-recovery.php`), `POST /api/admin/forgot-password` (generic
  response, 30s throttle, 30-min one-time sha256 token, emails via new
  `App\Mailer` with `MAIL_DRIVER=mail|log`), `POST /api/admin/reset-password`
  (updates password, revokes all sessions), `POST /api/admin/profile` and
  Users CRUD accept/validate email; login accepts username or email
  (`Auth::login` TTLs use MySQL `NOW()` to avoid PHP/DB timezone skew).
  `schema.sql` restored full table list (roles/users/auth_tokens/password_resets/
  settings/categories/posts/visits). CLI fallback `bin/reset-password.php`.
  Verified: migration idempotent; API e2e (TTL 720 vs 43200 min, profile/email
  validation, forgot generic + log link, reset + reuse rejection, old token 401,
  old password 401, new password login, duplicate/bad email 409/422, CLI reset);
  CDP UI flow on desktop/390/320 (remember cookie session/persistent, logout
  clears cookie+storage, forgot→log→reset→login notice→login as temp user,
  profile/users email fields, zero overflow/errors); admin `npm run build`
  passes; temp user/tokens/mail log cleaned up (18 posts, 1 admin user).
- 2026-12-21 (6): **broken post fallback image fixed** — `src/lib/wp.ts`
  `FALLBACK_IMAGE` pointed at `/media/focus/focus-og.png` (nonexistent; the real
  file is `public/media/focus-og.png`), so every image-less post rendered a
  broken `next/image` (optimizer 400 + "received text/html" noise in
  `next start` logs). Now `/media/focus-og.png`; home HTML shows the fixed
  `url=%2Fmedia%2Ffocus-og.png` (0 old references) and the optimizer answers
  200 image/png. CMS uploads also confirmed healthy end-to-end: home references
  `http://127.0.0.1:8080/uploads/…` and `/_next/image` on that origin → 200
  image/jpeg (the `/uploads` errors in the old server log were stale, from the
  pre-`media.ts` build). Root `npm run build` passes; `/`, `/article/78`,
  `/topic/কক্সবাজার`, `/search` all 200; all four services up.

- 2026-12-21 (5): **admin topbar/profile/logout + responsive polish + repo community files** —
  added sticky admin topbar showing Bengali date and signed-in account; dropdown
  navigates to new `#/profile` (প্রোফাইল ও নিরাপত্তা) or logs out. Backend
  `Auth::userFromToken` now returns `lastLoginAt`/`createdAt`; new
  `POST /api/admin/profile` (own username/display name/password; current password
  required, password change keeps current token and revokes others). New
  `ProfilePage.tsx` shows account info, permissions and profile/password form.
  Fixed admin mobile overflow: wrapped every table in `.table-wrap` and converted
  tables/ListEditor to labeled cards on phones (with `data-label`s), added
  visibility/pointer lock for closed sidebar drawer, moved ListEditor card layout
  to ≤860px; date/time pickers become fixed bottom sheets with backdrop on
  ≤600px; `SITE_URL` in admin now resolves local preview images to localhost Next
  instead of production; added admin favicon. Added `LICENSE` (MIT),
  `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, GitHub issue/PR
  templates, refreshed root `README.md`, updated `backend/README.md`, added
  `license` fields. Verified: admin `npm run build`; CDP at 1440/1280/768/390/320
  scrollW==clientW on dashboard/posts/profile/edit/settings/roles/users/login;
  interactions (date/time selection + preview, drawer nav close, checkbox toggle,
  profile submit, logout/auth guards 401/422); existing 18 posts intact.
- 2026-12-21 (4): **WYSIWYG post editor + host-agnostic media URLs** — added
  `admin/src/components/RichTextEditor.tsx` + `admin/src/editor.css` and wired it
  into `PostFormPage`: polished toolbar groups, block select (paragraph/H2/H3/
  blockquote), Ctrl+B/I/U + bold/italic/underline/strike, font size +/-,
  bullet/numbered lists, alignment, custom link modal, inline image upload with
  progress (inserts stored-relative `/uploads/…` image), fullscreen, HTML source
  toggle, undo/redo, clear formatting, sanitised paste, word count. Fixed the raw
  browser file input showing under the toolbar (hidden inline + CSS) and collapsed
  the feature-image direct URL box behind a toggle so only one visible uploader
  remains; headless Chrome screenshot verified the styled editor and single
  uploader. Backend upload now returns root-relative `/uploads/YYYY/MM/…` via
  `App\Media` (old absolute DB URLs migrated by `bin/migrate-media-urls.php`);
  Next resolves uploads via `src/lib/media.ts` against `CMS_API_URL` origin, admin
  via `publicImageUrl()` + Vite `/uploads` proxy. Verified **Next.js is running
  from backend CMS data**: `.env.local` has `CMS_API_URL=http://127.0.0.1:8080/api`,
  home HTML contains CMS brand logos resolved to `http://127.0.0.1:8080/uploads/…`
  (static defaults are `/media/logoLight.png`), and a temporary published CMS post
  (`wp_id=401`) rendered title/content on Next `/article/401`; test post/file
  removed (DB back to 18 posts, 0 visits). `admin npm run build` and root
  `npm run build` pass.
- 2026-12-21 (3): **CORS preflight + 405 fix** (`backend/public/index.php`) — the admin auth guard ran *outside* CORS, so OPTIONS preflights to `/api/admin/*` (which never carry a Bearer token) got 401 → **every cross-origin admin call beyond `/login` would have failed in production** (localhost masked it: same-origin + Vite proxy). CORS is now the **outermost** middleware: preflights short-circuit with 204 before auth, and 401/404 responses still get CORS headers. The wildcard `$app->options('/api/{path:.*}')` route (which turned unknown paths into 405 instead of 404) was removed. Verified: preflight → 204 + headers without token; admin GET without token → 401 *with* CORS headers; unknown `/api/nope` → 404; with token unknown `/api/admin/*` → 404 (without token → 401); login/users/posts/settings/`/admin` redirect + site :3000 all OK. Commit `0d8f131`.

- 2026-12-21 (2): **visitor analytics with Recharts + password visibility toggle** — backend `src/Visits.php` (page-view recording: bot filter, 30-min duplicate guard per visitor+path, no raw IPs — daily `sha256(ip|ua|date)`, geo fields; analytics aggregation: totals/today/range, zero-filled daily trend, hot topics by resolved category, hot posts by public article id, location breakdown), `Admin/VisitController.php` (`POST /api/visits` public), `Admin/AnalyticsController.php` (`GET /api/admin/analytics?days=`, `dashboard.view`); `visits` table added to `schema.sql` + idempotent `bin/migrate-analytics.php`; `index.php` routes + `/api/admin` no-store cache. Next.js: `src/app/api/track/route.ts` forwards beacons with Vercel/CF geo headers + forwarded IP to CMS, `src/components/VisitorTracker.tsx` (sendBeacon/fetch per pathname) mounted in root layout. Admin: **Recharts** (`recharts@^2.15.4`) dashboard with stat cards (users, total visitors, total views, today visitors, today views), 7/14/30-day area chart, hot posts bar chart, hot-topics ranked bars, location-wise bar chart, plus Bengali labels/number formatting and empty states; new `PasswordInput` (Eye/EyeOff toggle, `.pw-wrap`/`.pw-toggle`) used on LoginPage and UsersPage password field. Verified: migrations idempotent; tracking e2e — direct POST + Next `/api/track` (202, geo/ip forwarded, resolved post/category), duplicate/bot ignored, bad path 422/400, `/api/admin/analytics` auth + aggregation correct, test rows truncated; root `npm run build` passes (37 routes incl. dynamic `/api/track`); `admin npm run build` (tsc+vite) passes, `admin/dist` rebuilt; docs updated.

- 2026-12-21: **admin user manager + RBAC + page-wise settings** — new backend `src/Rbac.php` (permission catalog: `dashboard.view`, `posts.view`, `posts.create`, `posts.edit`, `posts.delete`, `categories.manage`, `settings.manage`, `users.manage`, `roles.manage`; `can/canAny/deny`), `Admin/UserController.php` (list/create/update/delete, password reset, activate/deactivate, last-admin & self guards; deactivation/password reset revokes tokens) and `Admin/RoleController.php` (list + catalog, create/update/delete; system `admin` role locked, roles in use blocked); `Auth` now returns `roleId/roleName/roleSlug/permissions[]`, rejects inactive users, records `last_login_at`; permission guards added to posts/categories/settings/upload/dashboard controllers; new tables/columns (`roles`, `users.role_id/is_active/last_login_at`) in `schema.sql` + idempotent `bin/migrate-rbac.php` (seeds admin/editor/author, assigns existing users to admin); `index.php` routes `/api/admin/users*` + `/api/admin/roles*`; `create-admin.php` assigns admin role. Admin SPA (`lucide-react` added): `auth.tsx` AuthProvider + `useAuth().can()`, `RequirePerm` route guard, `Layout` with collapsible icon sidebar groups (কন্টেন্ট / সেটিংস / অ্যাডমিন) that auto-open the active group, new `UsersPage` (`#/users`) and `RolesPage` (`#/roles`), `DashboardPage` adds users stat + permission-aware buttons; tabbed `SettingsPage` removed and replaced by `pages/settings/` (`SettingsLayout` + `SettingsRoute` + `SettingsSectionPage` + `SettingsSections`) with per-section URLs `#/settings/brand|nav|footer|contact|videos|ads|team`. Verified: migration run twice idempotent; API e2e — create role/user, limited-role 403s on posts.create/delete/settings/roles.create/upload/categories.manage while dashboard/posts list/categories/roles(read via users.manage)/users allowed, deactivation → 401 + inactive login 401, role change → author perms (create post 201, delete/settings 403), self-delete/self-deactivate/self-role-change/system-role edit+delete/role-in-use delete → 422, cleanup restored 1 user/3 roles/18 posts; `admin npm run build` (tsc+vite) passes; `admin/dist` rebuilt.

- 2026-12-17 (8): **admin form controls upgraded** — new `admin/src/components/FileUploader.tsx` (drag-and-drop + click-to-browse, type/size validation [images ≤5 MB, Bengali errors], XHR upload with **progress bar** via `api.ts:uploadFileWithProgress`, preview with file name, বাছুন/মুছুন, compact variant for table cells, `previewBg` for dark logos) now used **everywhere**: post form (instant upload → `image_url` — the deferred multipart `imageFile` path was removed from `createPost/updatePost/toFormData`), settings brand logos, ad-slot creatives, and `ListEditor` image columns (replaces `window.alert` errors with inline messages). New `admin/src/components/DateTimePicker.tsx` for প্রকাশের সময়: separate date+time inputs, quick chips (এখন/আজ/কাল/মুছুন) and a live **Bengali preview** ("আজ, রাত ১১:০৫" / "২০ ডিসেম্বর ২০২৬ (রবিবার), সকাল ৯:০০"); emits `YYYY-MM-DDTHH:mm`, empty = backend fills save-time now. Matching CSS (`.fu-*`, `.dt-*`, `.chip`) appended to `styles.css`. Verified: `tsc`+vite build pass, end-to-end through the preview proxy — login, upload → URL, create post with `image_url` (stored as post image) + `2026-12-21T09:30` (stored `2026-12-21 09:30:00`), empty `published_at` → now, draft hidden from public API, test posts/files cleaned up (public total back to 18).

- 2026-12-17 (7): **admin panel moved to its own subdomain** (`admin.focuscoxsbazar.com`) — `admin/vite.config.ts` now `base:'/'`, `outDir:'dist'` (committed; `backend/public/admin/` removed), dev/preview proxy `/api` → :8080. `admin/src/api.ts` picks the API origin at runtime: localhost → same-origin proxy, otherwise `VITE_API_URL` (default `https://api.focuscoxsbazar.com`) cross-origin. Backend: `/` and `/admin/*` 302-redirect to `ADMIN_URL` (env, default admin subdomain); `.htaccess`/`router.php` serve real files then Slim; `CORS_ORIGIN` env (default `*`) already allows the admin origin. Verified: `vite dev` + `vite preview` (dist) login/me/settings/posts through the proxy, built bundle contains the prod API URL + localhost check, CORS preflight 204 + GET 200 from `Origin: https://admin.focuscoxsbazar.com`, API `/`+`/admin`+deep paths redirect while `/api/*` + `/uploads/*` unaffected, Next site still 200.

- 2026-12-17 (6): **whole site now CMS-managed from the admin panel** — new `settings` table + `Settings.php` + public `GET /api/settings` + admin `GET/POST /api/admin/settings` (key allowlist) + `POST /api/admin/upload` (logos/photos/ads) + `bin/seed-settings.php` (seeds defaults; `--force` overwrites). Admin got a **সেটিংস** tab (7 sections: brand/logo with upload, navbar add/rename/reorder/hide + আরও menu, footer links/socials, contact, YouTube videos, 4 ad slots [banner, homeInline, articleSidebar, sidebarBottom] as HTML or image+link, team groups/members with photo+bio) built on a generic reorderable `ListEditor`. Frontend: `src/lib/cmsSettings.ts` (fetch + merge over static defaults — missing key = old data), `SettingsProvider`/`useSiteSettings()` wired in the root layout (Header/MobileMenu/Footer/VideoSection/ArticleSidebar now CMS-driven), server pages call `getSiteSettings()` (AdBanner, TopNews, search ad, contact, about, career, team list; `team/[slug]` is on-demand ISR with `revalidate=300`, `generateStaticParams` removed), `AdSlot` renders ad HTML/image/dashed placeholder, layout metadata became `generateMetadata`. Verified: settings roundtrip via API (nav rename → home/contact/team pages updated after ISR revalidation, restored), bad key → 422, no token → 401, upload → URL, admin `tsc+vite` build pass, **`npm run build` (Next) exit 0**, all routes 200 (home/team/contact/about/career/article/topic/search/team-slug), ads placeholder + videos empty state render, `/search` needs URL-encoded `q`.
- 2026-12-17 (5): **admin panel rebuilt as a separate React + Vite app** (`admin/`) — PHP views/controllers/`View.php`/`admin.css` deleted; backend is now JSON-only with **Bearer-token auth** (`auth_tokens` table, sha256-hashed, 7-day expiry, logout revokes) and `/api/admin/*` routes (login/logout/me, stats, posts CRUD incl. multipart image upload, categories CRUD). Vite `base: '/admin/'`, builds into committed `backend/public/admin/`, `router.php`+`.htaccess` serve the SPA shell for any `/admin*` path. Bengali UI (login/dashboard/posts/form/categories), token in localStorage, dev server proxies `/api` → :8080. Fixes: Bengali conjunct slugs (`\p{M}` kept → `জলবায়ু-ও-পরিবেশ`), create response now joins `categoryName`. Verified: login (wrong→401/right→token), `me`, stats, 401 without token, posts list/create/update/trash/permanent-delete, category CRUD, logout kills token, SPA shell at `/admin`, `/admin` and deep links, absolute assets, root→`/admin/` redirect, CORS preflight, Vite dev shell+proxy, public API unaffected, `npm run build` (Next) passed.
- 2026-12-17 (4): **custom PHP Slim + MySQL backend built and wired in** — `backend/` (Slim 4, PDO, session auth + CSRF, admin panel: login/dashboard/খবর CRUD with image upload/ক্যাটাগরি CRUD, public REST API `/api/posts|categories|headlines|health`, `bin/migrate-wp.php`, `bin/create-admin.php`, Apache `.htaccess` + `php -S` router). DB `focus_cms` seeded: 18 posts (wp_id 78–396), 17 categories, 17 WP images downloaded to `public/media/focus/wp/`. `src/lib/wp.ts` now tries `CMS_API_URL` first, then WP, then static. Verified: API list/filter/search/single/headlines/404; admin login (wrong+right password), CSRF 403, auth redirect, post create with image upload → API shows it (wp_id 401), trash→permanent delete, category CRUD; Next build passed and home/article/topic/search render CMS content (34 local CMS images on home); dead-CMS rebuild (`CMS_API_URL` → 127.0.0.1:9) falls back to WP correctly.
- 2026-12-17 (3): **WordPress headless integration** — new `src/lib/wp.ts` (REST client, junk-ID exclusion, static fallback); home/article/topic/search/location/header-ticker now read live WP data via server props (`revalidate: 300`); sections accept optional `stories` props (static defaults kept); `next.config.js` allows `focuscoxsbazar.com` images. WP still contains the 25 junk posts — excluded in code until trashed in WP admin. `npm run build` passed (19 pages); verified live WP images (`wp-content/uploads`) on home/article/topic, search “কক্সবাজার” → 14 results, location → 14 stories, junk IDs render not-found, and dead-API fallback (`WP_API_URL` → unreachable host) keeps every route working on static data.
- 2026-12-17 (2): home “ভিডিও” section added (`VideoSection` + `videoData.ts`, empty state until YouTube data is added); converter link removed from header and `NAV_MORE` (route still live). Team page hero renamed “Focus Cox's Bazar Teams”, cards link to new `/team/[slug]` detail pages (SSG, placeholder bios). `npm run build` passed (37 pages); team routes verified via HTTP + content checks.
- 2026-12-17: navbar reordered/renamed (প্রচ্ছদ, কক্সবাজার, চট্টগ্রাম, জাতীয়, আন্তর্জাতিক, রাজনীতি, জলবায়ু ও পরিবেশ, শিক্ষা, খেলাধুলা, বিনোদন); 25 junk posts (division/district lists, PPP/gov lists, ফোকাস কক্সবাজার) deleted from articleData/homeData/categoryData — 43 → 18 articles. `npm run build` passed (33 pages); home/topic/search/article routes verified via HTTP 200 and content checks (junk absent, new nav present, `/topic/চট্টগ্রাম` resolves). Note: missing article IDs render the not-found UI but return HTTP 200 (pre-existing streaming/loading-boundary behavior, also affects never-existing IDs).
- 2026-12-06: `npx next build` passed (57 pages).
- Desktop/mobile screenshots verified: tightened header, left-aligned nav + ticker, notification bell/panel, and scroll-progress button.
- Responsive audit at 320/360/390/768 px: no horizontal overflow after fixing the article share controls (they now stack/wrap on mobile).
- Mobile home top: compacted the `আলোচিত খবর` ticker bar and reduced the placeholder ad height so the scrolling headline stays visible on narrow screens.
- Mobile home: added a category lead block directly below the ad (large image, headline, excerpt) using the top story; the compact ticker follows it, and desktop layout is unchanged.
- Header hamburger uses `HamburgerIcon` and morphs into an X; the theme toggle cross-fades/rotates the sun and moon icons. The `আলোচিত খবর` RSS signal pulses outward with staggered wave arcs; reduced-motion disables it.
- Route-level `loading.tsx` skeletons cover home, article, topic, search, and static pages via `src/components/Skeletons.tsx`.
- Navbar dropdown contains Focus's own categories; all dropdown links resolve.
- Home includes “আমার এলাকার খবর” with বিভাগ/জেলা/উপজেলা filters; `/location` returns ranked local results. Cox's Bazar has all 9 upazilas; other districts currently have no upazila sub-list.
- Modernization pass: all component images converted to `next/image`; article pages now show reading progress, reading time, author box, related stories, and previous/next navigation.
- Category bar is now visible on mobile as a horizontal swipeable row with an edge fade; active nav item is highlighted and mobile submenu chevrons open the drawer.
- Accessibility: added a skip-to-content link and reduced-motion handling for smooth scrolling and the ticker animation.
