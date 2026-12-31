# Contributing to The Focus Cox's Bazar

Thank you for your interest in improving **The Focus Cox's Bazar** (`focuscoxsbazar.com`).
This repository contains three parts:

| Part | Path | Stack |
| --- | --- | --- |
| Public news site | `/` (`src/`, `public/`) | Next.js 14 App Router, TypeScript, Tailwind CSS |
| REST API + CMS | `backend/` | PHP 7.4+, Slim 4, MySQL, PDO |
| Admin panel | `admin/` | React + Vite + TypeScript (`admin/dist` is deployed) |

## Getting started

### 1. Public site

```bash
npm install
cp .env.local.example .env.local   # if present; otherwise create one (see below)
npm run dev                        # http://localhost:3000
```

Set `CMS_API_URL=http://127.0.0.1:8080/api` in `.env.local` to read content from
the local PHP backend. Without it, the site tries the legacy WordPress API and
then falls back to the bundled static data (`src/lib/*Data.ts`), so the site
always renders.

### 2. Backend API

```bash
cd backend
composer install
mysql -uroot -p -e "CREATE DATABASE focus_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -uroot -p focus_cms < sql/schema.sql
php bin/create-admin.php admin YOUR_PASSWORD
php -S 127.0.0.1:8080 -t public public/router.php
```

See [`backend/README.md`](backend/README.md) for migrations, settings seeding,
analytics and shared-hosting deployment.

### 3. Admin panel

```bash
cd admin
npm install
npm run dev      # http://localhost:5173 — proxies /api and /uploads to :8080
npm run build    # tsc + vite build → admin/dist (committed for deployment)
```

## Development guidelines

- **Content and UI copy stay in Bengali.** Brand names such as "Focus Cox's
  Bazar" may remain in English. Never introduce Dhaka Mail references or
  placeholder lorem ipsum.
- **Preserve article IDs.** Public URLs use `/article/<id>`; the backend's
  `wp_id` maps to that ID. Do not renumber existing posts.
- **Media is host-agnostic.** Uploads are stored under `backend/public/uploads/`
  and referenced as root-relative `/uploads/…`. Resolve them against the
  configured API/site origin (`src/lib/media.ts` on the site,
  `publicImageUrl()` in the admin) rather than hardcoding domains.
- **Keep the fallback chain working:** CMS → WordPress REST API → static data
  (`src/lib/wp.ts`). New site features should degrade gracefully.
- **Admin UI:** use existing design tokens (`--red`, `--dark`, `--line`, etc.),
  custom `Checkbox`, `DateTimePicker`, `FileUploader` and `RichTextEditor`
  components instead of native browser controls. Check mobile (320–390 px),
  tablet and desktop widths — the sidebar becomes an off-canvas drawer with a
  topbar, and tables/editors collapse to cards on small screens.
- **Do not commit** `node_modules/`, `.next/`, `.env*`, logs, or local
  screenshots. `admin/dist` **is** committed on purpose so shared hosting needs
  no Node tooling; rebuild it (`cd admin && npm run build`) whenever admin
  source changes.
- Keep dependencies minimal and avoid new runtime environment variables unless
  they are documented in the READMEs.

## Workflow

1. Fork the repository and create a branch from `main`:
   `git checkout -b fix/short-description` or `feat/short-description`.
2. Make focused commits with clear messages (e.g.
   `fix(admin): keep tables inside the viewport on mobile`).
3. Verify before opening a pull request:
   - `npm run build` (public site)
   - `cd admin && npm run build` (admin type-check + bundle)
   - `php -l` on changed PHP files, and test changed API endpoints.
   - Check the affected pages at desktop and mobile widths.
4. Open a pull request and describe the change, how it was tested, and include
   screenshots for visual changes. Fill in the pull request template.

## Reporting bugs / requesting features

Use the GitHub issue templates under `.github/ISSUE_TEMPLATE/`. For security
vulnerabilities, **do not open a public issue** — follow [`SECURITY.md`](SECURITY.md).

## Commit style

Prefer Conventional Commits-style prefixes: `feat`, `fix`, `docs`, `refactor`,
`style`, `chore`, `build`. Keep the subject line under ~72 characters and use
the body to explain the "why" when needed.

## License

This project is proprietary ([All Rights Reserved](LICENSE)). Contributions are
accepted only from authorized team members and become the exclusive property of
The Focus Cox's Bazar.
