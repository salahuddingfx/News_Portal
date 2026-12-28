# Deployment guide — own hosting / shared hosting with Node.js

This project has three parts:

| Part | Folder | Runs on | Example URL |
| --- | --- | --- | --- |
| Public news site | `/` (Next.js 14) | Node.js (your hosting's Node app or a VPS) | `https://focuscoxsbazar.com` |
| Admin panel | `admin/` (static files) | Any static hosting / subdomain | `https://admin.focuscoxsbazar.com` |
| CMS API | `backend/` (PHP Slim + MySQL) | PHP 8.x + MySQL (shared hosting is fine) | `https://api.focuscoxsbazar.com` |

The site can also run without a Node server (Vercel), but this guide covers
your own hosting where Node.js access is available.

## 1. Before you upload

Generate secrets (once, keep them safe):

```bash
openssl rand -hex 32   # use for JWT-like secrets below
```

You need:

- A **long random value** for `REVALIDATE_SECRET` (Next) and `SITE_REVALIDATE_SECRET` (backend). They must be equal.
- A real MySQL database, user, and password.
- A real admin password (do **not** use the local `Salah5537`).
- Working mail: either the host's `mail()` (cPanel sendmail) or a real mailbox for `MAIL_FROM`. For reliable delivery use the host's SMTP where possible — test the forgot-password email before launch.

## 1.5 No terminal? Drag-and-drop upload + browser setup

You do not need SSH or a terminal for the backend. Use cPanel **File Manager**.

### What to upload where

| Local folder | Upload to | Notes |
| --- | --- | --- |
| `backend/` (the whole folder **including `vendor/`**) | outside the web root, e.g. `/home/USER/backend` | Do **not** upload the local `.env`; create a new one on the server. Keep `storage/` |
| `backend/public/` contents (+ hidden `.htaccess`, `.user.ini`) | docroot of the `api` subdomain (e.g. `public_html/api`) | Contains `index.php`, `uploads/`, `setup.php` |
| `admin/dist/` contents (+ hidden `.htaccess`) | docroot of the `admin` subdomain | Static React admin panel |
| Next.js site (`src/`, `public/`, `package.json`, `next.config.js`, config files) | Node.js app folder | Built on the server (`npm run build`), or build locally and upload `.next/` too |

Tips:

- **Zip first**: compress the folder locally, upload the `.zip` in File Manager, then right-click → **Extract**. Zipping keeps hidden files (`.htaccess`, `.user.ini`) and `vendor/` intact. Drag-and-drop of thousands of small files is slow and may miss hidden files.
- In File Manager enable **Settings → Show Hidden Files (dotfiles)** so you can see `.htaccess`, `.user.ini`, `.env`.
- `backend/.gitignore` ignores `public/uploads/*` and `storage/`; those folders still must exist on the server and be **writable (755 or 775)**. Uploaded files go to `backend/public/uploads/YYYY/MM/` (images) and `backend/storage/cvs/YYYY/MM/` (career CVs). Do not delete these folders when you update code — they hold live uploads. Back them up.
- `.htaccess` blocks direct browsing of `.env`, `.sql`, `.json`, `.ini`; keep `backend/.env` next to `backend/src/`, not inside `public/`.

### Setup in the browser (no terminal)

1. In cPanel → **MySQL Databases**: create a database + user, add the user to the database (all privileges).
2. Create `backend/.env` on the server (File Manager → New File) with your DB details and add a temporary line:
   `SETUP_KEY=ekta-lomba-random-string` (any long random text), plus optional admin lines
   `SETUP_ADMIN_USERNAME=admin`, `SETUP_ADMIN_PASSWORD=<strong password>`,
   `SETUP_ADMIN_EMAIL=you@example.com`.
3. Open `https://api.focuscoxsbazar.com/setup.php?key=ekta-lomba-random-string`.
   - Check the status table (DB connection, folders writable).
   - **সব একবারে সেটআপ করুন** — one click: creates all tables, runs every migration, seeds default settings, creates `uploads/` and `storage/cvs/`, and creates the admin from the `.env` values.
   - The separate buttons (ধাপ ১ / ধাপ ২) do the same steps one by one if you prefer the form.

Important for `backend/.env`: write plain `KEY=value` lines — do not add quotes or spaces around values, and put comments on their own lines. The loader treats everything after `=` as the value.
4. When everything is ✓, **delete `backend/public/setup.php`** and remove the `SETUP_KEY` line from `.env`.

Without `SETUP_KEY` (or after deleting `setup.php`) the installer cannot run. `setup.php` returns 403 if the key is missing/wrong.

## 2. Database

If you have terminal/SSH access, you can do the same thing from the command line.
Import the schema and run the migrations:

```bash
mysql -u DB_USER -p DB_NAME < backend/sql/schema.sql
cd backend
php bin/seed-settings.php            # adds default settings (skips existing keys)
php bin/migrate-events.php
php bin/migrate-rbac.php
php bin/migrate-auth-recovery.php
php bin/migrate-user-avatar.php
php bin/migrate-analytics.php
php bin/migrate-media-urls.php
php bin/migrate-webp.php             # converts old uploads to WebP (safe to re-run)
php bin/migrate-contact-messages.php # contact inbox + rate limits tables
php bin/migrate-rate-limit.php
php bin/migrate-job-applications.php  # career applications table
```

Create the admin account (choose a strong password):

```bash
php bin/create-admin.php admin 'YOUR_STRONG_PASSWORD' 'Display Name' admin@focuscoxsbazar.com
```

All migrations are idempotent (safe to run twice).

## 3. Backend (PHP API)

Upload `backend/` (except `.env`; create it on the server) and point the
subdomain docroot at `backend/public`.

`backend/.env`:

```ini
DB_HOST=localhost
DB_NAME=your_db
DB_USER=your_user
DB_PASS=your_password
APP_BASE_URL=https://api.focuscoxsbazar.com
APP_DEBUG=false
ADMIN_URL=https://admin.focuscoxsbazar.com/
CORS_ORIGIN=https://admin.focuscoxsbazar.com
MAIL_DRIVER=mail
MAIL_FROM=no-reply@focuscoxsbazar.com
MAIL_FROM_NAME=The Focus Cox's Bazar
SITE_REVALIDATE_URL=https://focuscoxsbazar.com/api/revalidate
SITE_REVALIDATE_SECRET=<long random, same as REVALIDATE_SECRET>
SSE_MAX_SECONDS=20
```

Checklist:

- `backend/public/.htaccess` is present (pretty URLs, blocks `.env/.sql/.json`, compresses SVG).
- `backend/public/uploads/.htaccess` is present (stops PHP/script execution in uploads).
- `backend/storage/` is writable by PHP (mail log when `MAIL_DRIVER=log`).
- `backend/public/uploads/` is writable by PHP.
- PHP extensions: `pdo_mysql`, `gd`, `mbstring`, `fileinfo`.
- PHP limits: `upload_max_filesize=20M`, `post_max_size=24M` (`backend/public/.user.ini` for PHP-FPM/LiteSpeed; on cPanel multi-PHP it is read automatically).
- Delete `backend/.env` from git history if it was ever committed, and chmod it `600`.
- Test: `https://api.focuscoxsbazar.com/api/settings` should return JSON.

### Is the backend running?

PHP on shared hosting has no background process: it runs when a request
arrives. "Running" means the subdomain answers correctly. Open this URL in a
browser after upload:

`https://api.focuscoxsbazar.com/api/health`

In a browser this opens a styled status page (system checks, database row
counts and endpoint checks). For monitors/curl use `?format=json` (HTTP 200):

```json
{"status":"ok","db":"ok","uploads":"ok","storage":"ok","tables":12,"time":"..."}
```

- `status: error` (HTTP 503) means one of the checks failed — look at `db`,
  `uploads`, `storage` in the same JSON. `db: error` = wrong DB details in
  `backend/.env` or MySQL user not added to the database. `uploads: error` or
  `storage: error` = folder missing or not writable (set 755/775).
- Quick extra checks: `/api/settings` returns JSON, `/api/posts` returns posts,
  and the `setup.php` status table shows green ticks while it still exists.
- Do not use `/api/health` for uptime monitors only: it is public but exposes
  no secrets.

If the public site (Next.js) shows old/blank data, the API is up but the site
cannot reach it: check `CMS_API_URL=https://api.focuscoxsbazar.com/api` in the
Node app and its logs.

## 4. Admin panel

`admin/dist/` is already built and committed. Upload its contents to the
`admin` subdomain docroot (`https://admin.focuscoxsbazar.com/`) — **including
the hidden `.htaccess` file**. It enables clean URLs (`/dashboard`,
`/applications`, `/reset-password?token=…`) by serving `index.html` for every
non-file path, so page reloads and direct links work on Apache/cPanel. On
Nginx, add the equivalent `try_files $uri $uri/ /index.html;` rule.

If you change admin code:

```bash
cd admin
npm install
VITE_API_URL=https://api.focuscoxsbazar.com VITE_SITE_URL=https://focuscoxsbazar.com npm run build
# then upload the new admin/dist/
```

`ADMIN_URL` in `backend/.env` must point to this admin URL — password-reset
emails use it for the reset link.

## 5. Public site (Next.js on Node.js)

On the server, in the site folder:

```bash
npm install
# set environment variables first (see below)
npm run build
npm start        # serves on port 3000; put Nginx/Apache/cPanel proxy in front
```

Environment variables (hosting panel or `.env.local`):

```ini
CMS_API_URL=https://api.focuscoxsbazar.com/api
NEXT_PUBLIC_CMS_EVENTS_URL=https://api.focuscoxsbazar.com/api/events
REVALIDATE_SECRET=<same long random value as backend SITE_REVALIDATE_SECRET>
NODE_ENV=production
```

### cPanel / shared hosting with "Setup Node.js App"

1. cPanel → **Setup Node.js App** → create an app for `focuscoxsbazar.com`.
2. Application root: the folder where you uploaded the Next project. Application startup file: use a small `server.js` or set the start command to `npm start` (Next's `next start`).
3. Node version: 18 or newer (20 LTS recommended).
4. Add the environment variables above in the app's Environment Variables section.
5. Run `npm install` and `npm run build` in the app's terminal, then restart the app.
6. Make sure the domain's document root is proxied to the Node app port (cPanel's Node app does this for you).

### VPS / dedicated server (Nginx example)

Run the app with a process manager (systemd or pm2):

```bash
npm install -g pm2
pm2 start npm --name focus-site -- start
pm2 save && pm2 startup
```

Nginx proxy for `focuscoxsbazar.com` → `http://127.0.0.1:3000`:

```nginx
server {
  listen 443 ssl http2;
  server_name focuscoxsbazar.com www.focuscoxsbazar.com;
  # ssl_certificate ... (use certbot)
  client_max_body_size 25m;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;   # needed for live updates (SSE)
  }
}
```

Security headers (`X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy`, `Permissions-Policy`, `HSTS`) are already set by
`next.config.js`.

Do **not** run `npm run build` while `npm start`/`npm run dev` is running — they
share `.next`. Stop the app, build, then start it again.

## 6. Security checklist for go-live

Already in the code:

- Admin login and forgot-password rate limits (per IP and per account); public API, contact form and visit tracking limits.
- Passwords hashed (bcrypt), admin tokens stored as SHA-256 hashes, RBAC per endpoint.
- Prepared SQL everywhere, upload validation + WebP conversion, SVG script check, uploads folder blocks script execution.
- Security headers on the Next site; API error details hidden (`APP_DEBUG=false`); CORS restricted to the admin origin.
- `/api/revalidate` protected by shared secret.

Do at the host / firewall level (not in this code):

1. **HTTPS everywhere** — force redirect HTTP → HTTPS. Free Let's Encrypt/cPanel AutoSSL is enough.
2. **WAF / DDoS** — shared hosts usually have ModSecurity; ask your host to enable it. For real protection put **Cloudflare** (free plan) in front of the site and API: it gives WAF rules, rate limiting, bot protection and DDoS filtering. If on a VPS: enable UFW firewall (allow 22/80/443 only), fail2ban for SSH/admin, keep the OS patched.
3. **Rate limiting at the edge** — optional extra Cloudflare rate rules for `/api/admin/login`, `/api/contact`, `/api/visits`.
4. **Backups** — schedule daily MySQL dumps and a weekly copy of `backend/public/uploads/` (off-server if possible).
5. **Account hygiene** — rename the `admin` username, use a strong password, give each editor their own account, and check emails on every account so password reset works.
6. **SSH/VPS hardening** — key-only SSH login, disable root password login, keep ports closed except 22/80/443.
7. **Mail** — set SPF/DKIM for `focuscoxsbazar.com` so reset emails do not land in spam.

## 7. Post-deploy smoke test

Visit each URL and check it loads:

- `https://api.focuscoxsbazar.com/api/health` — `{"status":"ok","db":"ok","uploads":"ok","storage":"ok"}`
- `https://focuscoxsbazar.com/` — home with news and images
- `/article/<id>`, `/topic/কক্সবাজার`, `/tag/<tag>`, `/search`, `/location`
- `/about` (content comes from Admin → সেটিংস → আমাদের সম্পর্কে)
- `/career` (content + job openings from Admin → সেটিংস → ক্যারিয়ার)
- `/contact` — send a test message, then check Admin → যোগাযোগ বার্তা
- Admin login, forgot password email, reset password
- Publish a post in admin → home updates within a few seconds (live updates) and `/api/revalidate` is called
- Upload an image in admin → saved as `.webp` under `/uploads/`
- `curl -I https://focuscoxsbazar.com/` shows the security headers
- `curl -X POST https://api.focuscoxsbazar.com/api/admin/login` with wrong password 6+ times returns HTTP 429
