# Focus CMS — PHP Slim + MySQL API backend, React admin panel

Custom backend for **The Focus Cox's Bazar** Next.js site. WordPress is no longer
needed: publish news from the React admin panel, the site reads it through a REST API.

```
backend/                  PHP Slim API (JSON only — no server-rendered pages)
├── public/               ← web root (point Apache/vhost here)
│   ├── index.php         ← Slim app: /api/* public + /api/admin/* protected
│   ├── uploads/          ← uploaded media (git-ignored, writable)
│   ├── router.php        ← router for `php -S`
│   └── .htaccess         ← Apache rewrite (files → Slim)
├── src/
│   ├── Config.php        ← .env loader
│   ├── Database.php      ← shared PDO (utf8mb4, exceptions)
│   ├── Auth.php          ← Bearer tokens (sha256-hashed, 12h / 30d remember-me) + role/permissions
│   ├── Mailer.php        ← password-reset email (PHP mail() or log driver for local dev)
│   ├── Rbac.php          ← permission catalog + checks (role → permissions)
│   ├── Api.php           ← public REST API used by src/lib/wp.ts
│   ├── Helpers.php       ← escaping, flash, Bengali dates
│   └── Admin/            ← admin JSON controllers (auth, stats, posts, categories,
│                           settings, upload, users, roles)
├── bin/
│   ├── create-admin.php  ← create/update the admin login (assigns admin role)
│   ├── migrate-rbac.php  ← add roles/users columns + seed roles (existing DBs)
│   ├── migrate-auth-recovery.php ← add users.email + password_resets table
│   ├── migrate-user-avatar.php ← add users.avatar (profile photo path)
│   ├── migrate-events.php ← add events outbox table (SSE live updates)
│   └── Events.php       ← event outbox + SSE streams + ISR revalidate hook
│   ├── reset-password.php ← CLI password reset fallback (revokes sessions)
│   └── migrate-wp.php    ← one-time WP content + image migration
├── sql/schema.sql        ← all tables (roles, users, auth_tokens, password_resets,
│                           settings, categories, posts, visits)
└── .env                  ← DB/mail credentials (never committed)

admin/                    React + Vite admin panel (separate from backend/public)
├── src/pages/            ← Login, Dashboard, Posts, PostForm, Categories, Users,
│                           Roles, Profile + settings/ (per-section pages)
├── src/components/       ← responsive Layout (topbar + off-canvas drawer),
│                           RequirePerm, FileUploader, RichTextEditor,
│                           DateTimePicker, Checkbox, PasswordInput
├── src/auth.tsx          ← current user + permission checks (can(perm))
├── src/api.ts            ← typed API client (Bearer token in client-side cookie)
└── vite.config.ts        ← builds into admin/dist (deployed to the admin subdomain)
```

## Local development

API + DB:

```bash
cd backend
composer install
mysql -uroot -p -e "CREATE DATABASE focus_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -uroot -p focus_cms < sql/schema.sql
# existing DBs: run the migrations that apply (all are idempotent)
php bin/migrate-rbac.php
php bin/migrate-analytics.php
php bin/migrate-auth-recovery.php                # users.email + password_resets
php bin/migrate-user-avatar.php                  # users.avatar (profile photos)
php bin/migrate-events.php                       # events outbox for SSE live updates
php bin/create-admin.php admin YOUR_PASSWORD "ফোকাস এডমিন" admin@example.com
php bin/migrate-wp.php                           # optional: pull existing WP content
PHP_CLI_SERVER_WORKERS=6 php -d upload_max_filesize=20M -d post_max_size=24M -S 127.0.0.1:8080 -t public public/router.php
```

`PHP_CLI_SERVER_WORKERS` (PHP 7.4+) is only needed for local development with
SSE: a single-process `php -S` blocks all requests while a stream is open.


Admin panel (hot reload, proxies `/api` → :8080):

```bash
cd admin
npm install
npm run dev          # http://localhost:5173/ (proxies /api and /uploads → :8080)
npm run build        # outputs to admin/dist/ (tsc + vite)
```

Production admin = the contents of `admin/dist/` uploaded to the admin subdomain
docroot (e.g. `https://admin.focuscoxsbazar.com/`). Re-run `npm run build` in
`admin/` after UI changes (the build is committed).

Then in the Next.js repo root set `.env.local`:

```
CMS_API_URL=http://127.0.0.1:8080/api
```

Without `CMS_API_URL` the site falls back to the WordPress API, then to static data —
the chain is CMS → WP → static (`src/lib/wp.ts`).

## Public API (no auth — used by the Next.js site)

| Endpoint | Params | Returns |
| --- | --- | --- |
| `GET /api/posts` | `per_page` (≤100), `page`, `category` (comma names/slugs), `search`, `status` | `{items, total, page, per_page}` |
| `GET /api/posts/{id}` | — | single post or `404` |
| `GET /api/categories` | — | `{items:[{id,name,slug,postCount,…}]}` |
| `GET /api/headlines` | `limit` (≤20) | `{items:[{id,title,image,time}]}` |
| `GET /api/settings` | — | all site settings (brand, nav, footer, contact, videos, ads, team) |
| `GET /api/events` | `since` (or `Last-Event-ID` header) | **SSE stream** (`text/event-stream`) of public content events: `post.created/updated/trashed/deleted`, `category.created/updated/deleted`, `settings.updated`. Streams for ~20s (`SSE_MAX_SECONDS`), sends `retry: 3000` + heartbeats and ends with `event: close`; reconnect with the last id to catch up |
| `POST /api/visits` | `{path, referrer?, ip?, country?, region?, city?}` | records a page view (`{ok, counted}`); bots and repeat views of the same page within 30 min are ignored; no raw IP is stored (daily salted hash) |
| `GET /api/health` | — | `{status, db}` |

Posts carry `id` (public/WP-stable id → `/article/{id}`), `date`, `title`, `excerpt`,
`content` (HTML), `image`, `category {name, slug}`, `tags[]`, `author`.

## Site settings (managed in admin → "সেটিংস" tab)

One JSON value per key in the `settings` table; keys: `brand`, `nav`, `footer`,
`contact`, `videos`, `ads`, `team`. The Next.js site merges them over its static
defaults (`src/lib/cmsSettings.ts`), so a missing key = old hardcoded data.

- Seed the defaults once: `php bin/seed-settings.php` (add `--force` to
  overwrite existing edits — careful).
- `GET /api/settings` (public) — consumed by `getSiteSettings()` in the frontend.
- `POST /api/admin/settings` `{key, value}` — key is allowlisted.
- `POST /api/admin/upload` (multipart field `file`) — logos, team photos, ad
  creatives and post images; stores the file in `public/uploads/YYYY/MM/` and
  returns a **root-relative** `{url}` (`/uploads/YYYY/MM/file.ext`), never a
  hardcoded host. Image uploads are limited to **20 MB** (`App\Media::MAX_UPLOAD_MB`);
  `public/.user.ini` sets PHP `upload_max_filesize=20M` / `post_max_size=24M` for
  PHP-FPM/CGI/LiteSpeed hosting (local `php -S` ignores `.user.ini`, so use the
  `-d` flags shown above). `App\Media` normalises legacy absolute upload URLs in post
  content/settings; run `php bin/migrate-media-urls.php` once on existing DBs.
  Clients resolve `/uploads/…` against their configured backend base URL
  (`CMS_API_URL` origin on the Next site, `VITE_API_URL` on the admin panel).
- Frontend picks up changes on its next ISR revalidation (~2 min).

## Post editor (admin panel)

The admin post form uses a custom WYSIWYG editor (`admin/src/components/RichTextEditor.tsx`
+ `admin/src/editor.css`) backed by the existing HTML `content` column: paragraphs/
H2/H3/blockquote, bold/italic/underline/strikethrough, font size up/down, lists,
alignment, custom link dialog, inline image upload (uploaded via `/api/admin/upload`
and stored as relative `/uploads/…` in content), undo/redo, clear format, fullscreen
and HTML source toggle. Post cover image uses `FileUploader`; the optional direct
URL box is collapsed behind a toggle so only one uploader is visible.

## Admin API (Bearer token required except public auth endpoints)

| Endpoint | Notes |
| --- | --- |
| `POST /api/admin/login` | `{username,password,remember?}` (username or email) → `{token,user}`; 401 on bad credentials or inactive user. Token TTL: 12h, or 30 days when `remember` is true |
| `POST /api/admin/forgot-password` | **public** — `{username}` (username or email); emails a 30-minute reset link when the active account has an email; always returns the same generic message |
| `POST /api/admin/reset-password` | **public** — `{token,password}`; consumes the one-time token, updates the password and revokes all sessions |
| `POST /api/admin/logout` | revokes the token |
| `GET /api/admin/me` | current user incl. `email`, `roleId/roleName/roleSlug/permissions[]`, `lastLoginAt`, `createdAt` |
| `POST /api/admin/profile` | update own `display_name`/`username`/`email`; optional password change requires `current_password` + `new_password` (revokes other sessions) |
| `GET /api/admin/events` | **SSE stream** of admin events filtered by the signed-in user's role permissions (`post.*`, `category.*`, `settings.updated`, `user.*`, `role.*`, `visit.created` throttled). Same bounded-stream / `since` / `Last-Event-ID` protocol as `/api/events`. Admin SPA consumes it via `fetch()` streaming so the Bearer token is sent |
| `GET /api/admin/stats` | dashboard counts + recently updated posts (`dashboard.view`) |
| `GET /api/admin/analytics` | `?days=1..90` (default 14) → visitor summary, daily trend (`views`/`visitors`), hot topics, hot posts, location breakdown (`dashboard.view`) |
| `GET /api/admin/posts` | `?status=publish|draft|trash&q=…` (all statuses) (`posts.view`) |
| `GET /api/admin/posts/{id}` | full detail incl. `content`, `imageAlt` (`posts.view`) |
| `POST /api/admin/posts` | create — `multipart/form-data` or JSON (`posts.create`) |
| `POST /api/admin/posts/{id}` | update (no image → keeps existing) (`posts.edit`) |
| `POST /api/admin/posts/{id}/delete` | `{permanent:true}` deletes, otherwise trashes (`posts.delete`) |
| `GET/POST /api/admin/categories`, `…/{id}`, `…/{id}/delete` | category CRUD (`categories.manage`; GET also allowed to post editors) |
| `GET /api/admin/settings` · `POST /api/admin/settings` | read / write one settings key (`settings.manage`) |
| `POST /api/admin/upload` | multipart field `file` → `{url}` (`posts.create`/`posts.edit`/`settings.manage`) |
| `GET /api/admin/users` · `POST /api/admin/users` | list / create users (`users.manage`) |
| `POST /api/admin/users/{id}` · `…/{id}/delete` | update (password optional) / delete (`users.manage`) |
| `GET /api/admin/roles` | roles with user counts + permission catalog (`roles.manage` or `users.manage`) |
| `POST /api/admin/roles`, `…/{id}`, `…/{id}/delete` | role CRUD with `permissions[]` (`roles.manage`) |

Send `Authorization: Bearer <token>` on every protected call. Missing/expired
token → `401`; valid token without the required permission → `403`.

## RBAC (roles + permissions)

- `users.role_id` points at `roles`; `roles.permissions` is a JSON array of keys
  from `App\Rbac::CATALOG` (`dashboard.view`, `posts.view`, `posts.create`,
  `posts.edit`, `posts.delete`, `categories.manage`, `settings.manage`,
  `users.manage`, `roles.manage`).
- Seeded roles: **admin** (`slug=admin`, `is_system=1` — implicitly allowed every
  permission, cannot be edited/deleted), **editor**, **author**.
- `GET /api/admin/me` returns `permissions[]`; the React panel uses it to hide
  sidebar items and gate routes (`RequirePerm`).
- Any signed-in user can open **প্রোফাইল ও নিরাপত্তা** (`#/profile`) from the
  topbar account dropdown to update their display name/username/email, upload a
  profile photo, or change their password (`POST /api/admin/profile`); changing
  the password keeps the current session and revokes every other token. The
  same dropdown has a logout action. Profile photos are also editable from the
  **ব্যবহারকারী** page (upload/remove via `POST /api/admin/upload`, stored as a
  root-relative `/uploads/…` path in `users.avatar`) and appear in the topbar,
  account menu and user list (initial-letter fallback when none is set).
- Login page has a custom **মনে রাখুন** (remember me) checkbox and **পাসওয়ার্ড
  ভুলে গেছেন?** link (`#/forgot-password` → emailed `#/reset-password?token=…`).
  Remembered logins use a 30-day persistent cookie + localStorage; unchecked
  logins use a session cookie + sessionStorage and a 12-hour server token. Add
  an email in Profile (or Users) so reset links can be delivered. Without email
  or working mail, reset with `php bin/reset-password.php <username> <new-password>`.
- Mail is sent via PHP `mail()` by default (`MAIL_DRIVER=mail`,
  `MAIL_FROM=no-reply@focuscoxsbazar.com`, `MAIL_FROM_NAME=…`). For local dev,
  `MAIL_DRIVER=log` writes reset links to `backend/storage/mail.log` (git-ignored).
- Guard rails: cannot delete/deactivate yourself or change your own admin role;
  the last active admin can never be removed/demoted/deactivated; deactivating
  a user or resetting their password (by someone else) revokes their tokens.
- Admin panel: **ব্যবহারকারী** (`#/users`) and **রোল ও অনুমতি** (`#/roles`)
  live under the collapsible "অ্যাডমিন" sidebar group. Settings are per-page
  (`#/settings/brand`, `…/nav`, `…/footer`, `…/contact`, `…/videos`, `…/ads`,
  `…/team`) under the collapsible "সেটিংস" group. A sticky topbar shows the
  current date and signed-in account (profile menu + logout); at ≤900px the
  sidebar becomes an off-canvas drawer and tables/list editors collapse into
  cards.

## Visitor analytics

- The Next.js site mounts `VisitorTracker` (root layout) → `POST /api/track`
  (Next route handler) which attaches Vercel/Cloudflare geo headers + IP and
  forwards to the backend `POST /api/visits`.
- Table `visits` (raw IPs never stored): page path, resolved `post_id` (public
  article id) / `category` name, `country`, `region`, `city`, `referrer`.
- Dashboard (admin SPA) renders **Recharts** charts: total/today visitors &
  page views, 7/14/30-day visitor trend (area chart), hot posts (bar chart),
  hot topics (ranked bars) and location-wise visitors (bar chart).

## Live updates (SSE)

Everything updates event-wise instead of waiting for the ISR timer:

- **Outbox:** every mutation appends to `events` (`Events::emit` in
  `src/Events.php`): `PostController` (`post.created/updated/trashed/deleted`),
  `CategoryController` (`category.*`), `SettingsController` (`settings.updated`),
  `UserController` (`user.*`), `RoleController` (`role.*`), `AuthController`
  profile (`user.updated` self) and `VisitController` (`visit.created`,
  throttled to one per 4s). Rows older than 7 days are pruned occasionally (max
  1000 rows kept). Emits never break the save if the table is missing.
- **Streams:** public `GET /api/events` (content prefixes only) and
  authenticated `GET /api/admin/events` (permission-filtered via `App\Rbac`).
  Streams are bounded (`SSE_MAX_SECONDS`, default 20s), send heartbeats and
  close with `event: close` so PHP workers are not held forever. On a fresh
  connection without `since` only new events are streamed; reconnects pass
  `since=<lastId>` or `Last-Event-ID`.
- **Admin SPA:** `admin/src/live.tsx` (`LiveProvider`, `useLiveEvents`,
  `useLiveStatus`) consumes `/api/admin/events` with `fetch()` + Bearer token
  and reloads Posts/Categories/Users/Roles/Dashboard/Settings and the signed-in
  user profile silently. Topbar shows a Bengali live status pill
  (লাইভ / সংযোগ হচ্ছে… / অফলাইন).
- **Public site:** `src/components/LiveUpdates.tsx` opens `EventSource` on
  `NEXT_PUBLIC_CMS_EVENTS_URL` (fallback: local `http://127.0.0.1:8080/api/events`,
  production `https://api.focuscoxsbazar.com/api/events`) and debounces
  `router.refresh()` for content events.
- **On-demand ISR:** after post/category/settings events the backend POSTs
  `{type}` to `SITE_REVALIDATE_URL` with `X-Revalidate-Secret:
  SITE_REVALIDATE_SECRET` (in a shutdown callback, 2s timeout, best-effort).
  The Next.js route `POST /api/revalidate` checks `REVALIDATE_SECRET` and calls
  `revalidatePath('/', 'layout')`.
- **Env:** backend `SITE_REVALIDATE_URL` / `SITE_REVALIDATE_SECRET`; Next
  `REVALIDATE_SECRET` (same value) and optional `NEXT_PUBLIC_CMS_EVENTS_URL`.
  Leave them unset and nothing breaks (the site falls back to ISR + static).

## Deploying to shared hosting (cPanel)

1. Build the admin once: `cd admin && npm install && npm run build` (output: `admin/dist/`,
   committed to the repo — no Node needed on the server).
2. Upload the `backend/` folder (vendor included or run `composer install` on the server).
3. Create a MySQL database + user in cPanel, import `sql/schema.sql` (existing DBs
   predating RBAC: also run `php bin/migrate-rbac.php`; predating analytics:
   `php bin/migrate-analytics.php`; predating relative media paths:
   `php bin/migrate-media-urls.php`), put credentials in `backend/.env`
   (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`).
4. Set the URL/env vars in `backend/.env`:
   - `APP_BASE_URL=https://api.yourdomain.com` (used to normalise legacy media
     URLs; uploads themselves are stored/returned as relative `/uploads/…` paths)
   - `ADMIN_URL=https://admin.yourdomain.com/` (where the admin SPA lives; `/` and
     `/admin/*` on the API host 302-redirect there)
   - `CORS_ORIGIN=https://admin.yourdomain.com` (browser origin allowed to call
     the API cross-origin; `*` also works — auth is Bearer tokens; the admin
     token cookie is host-only to the admin origin and not sent to the API)
   - `MAIL_DRIVER=mail`, `MAIL_FROM=no-reply@yourdomain.com` (password-reset
     emails via the host sendmail)
   - Existing databases: run `php bin/migrate-auth-recovery.php` (adds
     `users.email` + `password_resets`), `php bin/migrate-user-avatar.php`
     (adds `users.avatar`) and `php bin/migrate-events.php` (adds `events`);
     add email addresses from Profile/Users or pass the email to
     `bin/create-admin.php`.
   - Optional live updates: set `SITE_REVALIDATE_URL=https://your-site.vercel.app/api/revalidate`
     and a long random `SITE_REVALIDATE_SECRET`; set the same value as
     `REVALIDATE_SECRET` in Vercel. SSE needs a web server that can hold a
     worker for ~20s (Apache/FPM is fine; on shared hosts with few PHP-FPM
     workers, lower `SSE_MAX_SECONDS` or use LiteSpeed/Apache with enough
     workers).
5. Point the api subdomain document root at `backend/public` (`.htaccess` included).
6. Create a **second subdomain for the admin** (e.g. `admin.yourdomain.com`) with its
   own docroot and upload the **contents of `admin/dist/`** there. The built SPA
   calls `https://api.yourdomain.com` cross-origin (override at build time with
   `VITE_API_URL=… npm run build` if the API is elsewhere).
7. Run `php bin/create-admin.php admin STRONG_PASSWORD "Display Name" admin@yourdomain.com` over SSH (or via a one-off PHP script).
8. In Vercel set env `CMS_API_URL=https://api.yourdomain.com/api`; optional
   `REVALIDATE_SECRET` (matching backend `SITE_REVALIDATE_SECRET`) and
   `NEXT_PUBLIC_CMS_EVENTS_URL=https://api.yourdomain.com/api/events`, then redeploy.

Uploads land in `backend/public/uploads/` — keep that directory writable (755/775).
If the host ignores `.user.ini` (e.g. Apache `mod_php`), raise `upload_max_filesize`
to `20M` and `post_max_size` to `24M` in the cPanel MultiPHP INI Editor (or an
Apache `php_value` block) so the 20 MB admin limit works end to end.

## Security notes

- Passwords: `password_hash()` / `password_verify()`.
- Admin auth = Bearer tokens; only the sha256 hash is stored (12h normal, 30d with
  remember-me), revoked on logout, password reset/change, deactivation or user
  deletion. The browser stores the token in a host-only client-side cookie
  (plus localStorage/sessionStorage depending on remember-me); reset emails are
  delivered by PHP `mail()` and reset tokens are sha256-hashed, one-time and
  expire in 30 minutes. Reset requests are throttled and always return a generic
  response to prevent account enumeration.
- RBAC: every `/api/admin/*` controller enforces a permission via `Rbac::deny()`;
  inactive users' tokens are rejected and the admin `is_system` role is locked.
- All queries are prepared statements; output escaped with `htmlspecialchars`.
- `.env`, `vendor/` and `public/uploads/` are git-ignored (built admin IS committed
  so hosting uploads need no Node tooling).
- Changing your own password from the profile page requires the current
  password and revokes your other sessions.
- Add an email address in Profile/Users (or via `bin/create-admin.php`) so the
  forgot-password flow can send reset links; otherwise use the CLI fallback
  `php bin/reset-password.php <username> <new-password>`.
- Change the default admin password immediately after first login.
