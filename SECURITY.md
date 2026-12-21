# Security Policy

## Supported versions

Only the latest commit on the `main` branch (and the currently deployed
[focuscoxsbazar.com](https://focuscoxsbazar.com) / admin panel) receives
security fixes. Older commits and forks are not supported.

## Reporting a vulnerability

Please **do not report security vulnerabilities in public GitHub issues,
pull requests or discussions**.

Instead, email **info@focuscoxsbazar.com** with the subject
`Security report — News_Portal`, or use GitHub's private vulnerability
reporting feature if it is enabled for this repository. Include:

- the affected component or URL (public site, API, or admin panel),
- steps to reproduce or a proof of concept,
- the potential impact,
- any suggested mitigation (optional).

We will acknowledge the report within a few business days and keep you updated
on remediation. Please allow reasonable time for a fix before public disclosure.

## Scope and known security model

This repository is a news portal with a custom PHP/MySQL CMS and a separate
React admin panel. In scope:

- Authentication and authorization flaws in `/api/admin/*` (Bearer tokens, RBAC,
  user/role administration).
- SQL injection, cross-site scripting (XSS), CSRF or file-upload abuse in the
  backend/admin.
- Exposure of credentials, tokens or personal data (visitor analytics must not
  store raw IP addresses).
- Public site vulnerabilities that could compromise content integrity or
  visitors.

Out of scope: issues that require admin credentials already compromised,
denial-of-service through resource exhaustion, missing security headers without
a demonstrated impact, and reports about placeholder/static demo content.

## Operational security notes

- Never commit `.env`, database passwords, admin passwords or API tokens.
  `.env` files are git-ignored; keep server credentials out of tickets and
  screenshots.
- After first deployment, log in and change the initial admin password
  immediately. Use a strong, unique password for each operator.
- Admin tokens are random 256-bit values; only their SHA-256 hash is stored,
  they expire after 7 days, and they are revoked on logout, deactivation,
  password reset or user deletion.
- Keep PHP, MySQL, Node and dependencies updated. Run `npm audit` and
  `composer audit` periodically.
- Back up the database and `backend/public/uploads/` regularly, and restrict
  access to the API/admin hosts over HTTPS.
