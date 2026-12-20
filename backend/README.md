# Focus CMS — PHP Slim + MySQL backend & admin panel

Custom backend for **The Focus Cox's Bazar** Next.js site. WordPress is no longer
needed: publish news from the admin panel, the site reads it through a REST API.

```
backend/
├── public/            ← web root (point Apache/vhost here)
│   ├── index.php      ← Slim app: /api/* + /admin/*
│   ├── router.php     ← router for `php -S`
│   ├── .htaccess      ← Apache rewrite
│   └── admin.css
├── src/
│   ├── Config.php     ← .env loader
│   ├── Database.php   ← shared PDO (utf8mb4, exceptions)
│   ├── Auth.php       ← session login + CSRF tokens
│   ├── Api.php        ← public REST API used by src/lib/wp.ts
│   ├── Helpers.php    ← escaping, flash, Bengali dates
│   └── Admin/         ← admin controllers (login, dashboard, posts, categories)
├── views/             ← PHP templates (Bengali UI)
├── bin/
│   ├── create-admin.php   ← create/update the admin login
│   └── migrate-wp.php     ← one-time WP content + image migration
├── sql/schema.sql     ← tables: users, categories, posts
└── .env               ← DB credentials (never committed)
```

## Local development

```bash
cd backend
composer install
mysql -uroot -p -e "CREATE DATABASE focus_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -uroot -p focus_cms < sql/schema.sql
php bin/create-admin.php admin YOUR_PASSWORD     # admin login
php bin/migrate-wp.php                           # optional: pull existing WP content
php -S 127.0.0.1:8080 -t public public/router.php
```

- Admin panel: http://127.0.0.1:8080/admin
- API: http://127.0.0.1:8080/api/posts, `/api/posts/{id}`, `/api/categories`,
  `/api/headlines?limit=5`, `/api/health`

Then in the Next.js repo root set `.env.local`:

```
CMS_API_URL=http://127.0.0.1:8080/api
```

Without `CMS_API_URL` the site falls back to the WordPress API, then to static data —
the chain is CMS → WP → static (`src/lib/wp.ts`).

## API

| Endpoint | Params | Returns |
| --- | --- | --- |
| `GET /api/posts` | `per_page` (≤100), `page`, `category` (comma names/slugs), `search`, `status` | `{items, total, page, per_page}` |
| `GET /api/posts/{id}` | — | single post or `404` |
| `GET /api/categories` | — | `{items:[{id,name,slug,postCount,…}]}` |
| `GET /api/headlines` | `limit` (≤20) | `{items:[{id,title,image,time}]}` |
| `GET /api/health` | — | `{status, db}` |

Posts carry `id` (public/WP-stable id → `/article/{id}`), `date`, `title`, `excerpt`,
`content` (HTML), `image`, `category {name, slug}`, `tags[]`, `author`.

## Deploying to shared hosting (cPanel)

1. Upload the `backend/` folder (vendor included or run `composer install` on the server).
2. Create a MySQL database + user in cPanel, import `sql/schema.sql`, put credentials
   in `backend/.env` (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`).
3. Set `APP_BASE_URL=https://api.yourdomain.com` (used for uploaded-image URLs) and
   `CORS_ORIGIN=https://www.yourdomain.com` (or `*`).
4. Point the domain/subdomain document root at `backend/public` (`.htaccess` included).
5. Run `php bin/create-admin.php admin STRONG_PASSWORD` over SSH (or via a one-off PHP script).
6. In Vercel set env `CMS_API_URL=https://api.yourdomain.com/api` and redeploy.

Uploads land in `backend/public/uploads/` — keep that directory writable (755/775).

## Security notes

- Passwords: `password_hash()` / `password_verify()`.
- Every admin POST requires a session CSRF token (403 without it).
- All queries are prepared statements; output is escaped with `htmlspecialchars`.
- `.env`, `vendor/` and `public/uploads/` are git-ignored.
- Change the default admin password immediately after first login.
