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
│   ├── Auth.php          ← Bearer tokens (sha256-hashed, 7-day expiry) + role/permissions
│   ├── Rbac.php          ← permission catalog + checks (role → permissions)
│   ├── Api.php           ← public REST API used by src/lib/wp.ts
│   ├── Helpers.php       ← escaping, flash, Bengali dates
│   └── Admin/            ← admin JSON controllers (auth, stats, posts, categories,
│                           settings, upload, users, roles)
├── bin/
│   ├── create-admin.php  ← create/update the admin login (assigns admin role)
│   ├── migrate-rbac.php  ← add roles/users columns + seed roles (existing DBs)
│   └── migrate-wp.php    ← one-time WP content + image migration
├── sql/schema.sql        ← tables: roles, users, auth_tokens, categories, posts, settings
└── .env                  ← DB credentials (never committed)

admin/                    React + Vite admin panel (separate from backend/public)
├── src/pages/            ← Login, Dashboard, Posts, PostForm, Categories, Users,
│                           Roles, Profile + settings/ (per-section pages)
├── src/components/       ← responsive Layout (topbar + off-canvas drawer),
│                           RequirePerm, FileUploader, RichTextEditor,
│                           DateTimePicker, Checkbox, PasswordInput
├── src/auth.tsx          ← current user + permission checks (can(perm))
├── src/api.ts            ← typed API client (Bearer token in localStorage)
└── vite.config.ts        ← builds into admin/dist (deployed to the admin subdomain)
```

## Local development

API + DB:

```bash
cd backend
composer install
mysql -uroot -p -e "CREATE DATABASE focus_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -uroot -p focus_cms < sql/schema.sql
# existing DB from before RBAC (roles table + users.role_id/is_active/last_login_at):
php bin/migrate-rbac.php
php bin/create-admin.php admin YOUR_PASSWORD     # admin login (gets the admin role)
php bin/migrate-wp.php                           # optional: pull existing WP content
php -S 127.0.0.1:8080 -t public public/router.php
```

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
  hardcoded host. `App\Media` normalises legacy absolute upload URLs in post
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

## Admin API (Bearer token required except login)

| Endpoint | Notes |
| --- | --- |
| `POST /api/admin/login` | `{username,password}` → `{token,user}`; 401 on bad credentials or inactive user |
| `POST /api/admin/logout` | revokes the token |
| `GET /api/admin/me` | current user incl. `roleId/roleName/roleSlug/permissions[]`, `lastLoginAt`, `createdAt` |
| `POST /api/admin/profile` | update own `display_name`/`username`; optional password change requires `current_password` + `new_password` (revokes other sessions) |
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
  topbar account dropdown to update their display name/username or password
  (`POST /api/admin/profile`); changing the password keeps the current session
  and revokes every other token. The same dropdown has a logout action.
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
     the API cross-origin; `*` also works — auth is Bearer tokens, no cookies)
5. Point the api subdomain document root at `backend/public` (`.htaccess` included).
6. Create a **second subdomain for the admin** (e.g. `admin.yourdomain.com`) with its
   own docroot and upload the **contents of `admin/dist/`** there. The built SPA
   calls `https://api.yourdomain.com` cross-origin (override at build time with
   `VITE_API_URL=… npm run build` if the API is elsewhere).
7. Run `php bin/create-admin.php admin STRONG_PASSWORD` over SSH (or via a one-off PHP script).
8. In Vercel set env `CMS_API_URL=https://api.yourdomain.com/api` and redeploy.

Uploads land in `backend/public/uploads/` — keep that directory writable (755/775).

## Security notes

- Passwords: `password_hash()` / `password_verify()`.
- Admin auth = Bearer tokens; only the sha256 hash is stored, 7-day expiry, revoked
  on logout, deactivation, admin password reset or user deletion.
- RBAC: every `/api/admin/*` controller enforces a permission via `Rbac::deny()`;
  inactive users' tokens are rejected and the admin `is_system` role is locked.
- All queries are prepared statements; output escaped with `htmlspecialchars`.
- `.env`, `vendor/` and `public/uploads/` are git-ignored (built admin IS committed
  so hosting uploads need no Node tooling).
- Changing your own password from the profile page requires the current
  password and revokes your other sessions.
- Change the default admin password immediately after first login.
