-- Custom CMS schema for The Focus Cox's Bazar (PHP Slim + MySQL/MariaDB)
-- Import with: mysql -u root -p focus_cms < sql/schema.sql
-- Existing installs: run the migrations in bin/ (migrate-rbac.php,
-- migrate-analytics.php, migrate-auth-recovery.php) instead of re-importing.

-- Roles + permission sets for the admin panel (RBAC). permissions = JSON array
-- of keys from App\Rbac::CATALOG. slug `admin` (is_system = 1) is superuser.
CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  permissions LONGTEXT NOT NULL,
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_role_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(128) NOT NULL DEFAULT '',
  email VARCHAR(190) NULL,
  avatar VARCHAR(600) NOT NULL DEFAULT '',
  role_id INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_user_email (email),
  KEY idx_user_role (role_id),
  CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bearer tokens for the React admin panel (stateless, cross-origin safe).
-- Expiry: 12 hours normally, 30 days when "remember me" is selected.
CREATE TABLE IF NOT EXISTS auth_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL COMMENT 'sha256 of the raw token',
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_token_hash (token_hash),
  KEY idx_token_user (user_id),
  CONSTRAINT fk_token_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One-time password reset tokens (sha256-hashed, 30-minute expiry).
CREATE TABLE IF NOT EXISTS password_resets (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_reset_token (token_hash),
  KEY idx_reset_user (user_id),
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Site-wide settings managed from the React admin (brand, navbar, team,
-- contact, videos, ads …). One JSON value per key.
CREATE TABLE IF NOT EXISTS settings (
  skey VARCHAR(64) NOT NULL PRIMARY KEY,
  svalue LONGTEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  wp_id INT UNSIGNED NULL UNIQUE,
  name VARCHAR(128) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  meta_title VARCHAR(255) NOT NULL DEFAULT '',
  meta_description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_cat_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  wp_id INT UNSIGNED NOT NULL UNIQUE COMMENT 'Public article id — keeps /article/<id> URLs stable',
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(500) NOT NULL DEFAULT '',
  excerpt TEXT NULL,
  content LONGTEXT NULL,
  image VARCHAR(600) NOT NULL DEFAULT '',
  image_alt VARCHAR(500) NOT NULL DEFAULT '',
  category_id INT UNSIGNED NULL,
  tags VARCHAR(600) NOT NULL DEFAULT '',
  author VARCHAR(128) NOT NULL DEFAULT '',
  status ENUM('publish','draft','trash') NOT NULL DEFAULT 'publish',
  published_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_status_date (status, published_at),
  KEY idx_category (category_id),
  CONSTRAINT fk_post_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Event outbox for the SSE live-update streams (GET /api/events and
-- GET /api/admin/events). Every content mutation appends a row; clients
-- subscribe and refresh only the affected views. Pruned automatically.
CREATE TABLE IF NOT EXISTS events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(80) NOT NULL,
  entity VARCHAR(40) NOT NULL DEFAULT '',
  entity_id VARCHAR(80) NOT NULL DEFAULT '',
  payload LONGTEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_event_time (created_at),
  KEY idx_event_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Page views tracked by the public site (POST /api/visits) for the admin
-- dashboard analytics. Raw IPs are never stored — only a daily sha256 hash.
CREATE TABLE IF NOT EXISTS visits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  visitor_hash CHAR(64) NOT NULL COMMENT 'sha256(ip|user-agent|date) — no raw IP stored',
  path VARCHAR(255) NOT NULL,
  post_id INT UNSIGNED NULL COMMENT 'public article id (posts.wp_id)',
  category VARCHAR(128) NOT NULL DEFAULT '',
  country VARCHAR(64) NOT NULL DEFAULT '',
  region VARCHAR(128) NOT NULL DEFAULT '',
  city VARCHAR(128) NOT NULL DEFAULT '',
  referrer VARCHAR(255) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_visit_time (created_at),
  KEY idx_visit_post (post_id),
  KEY idx_visit_visitor (visitor_hash, created_at),
  KEY idx_visit_location (country, region, city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact-form messages from the public site (managed in the admin inbox).
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  email VARCHAR(190) NOT NULL,
  subject VARCHAR(200) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status ENUM('new','read','replied') NOT NULL DEFAULT 'new',
  ip_hash CHAR(64) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_contact_status (status, created_at),
  KEY idx_contact_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Career page job applications (CV PDFs live outside the web root in
-- backend/storage/cvs/ and are downloaded via the admin API only).
CREATE TABLE IF NOT EXISTS job_applications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_title VARCHAR(160) NOT NULL,
  name VARCHAR(128) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  cover_letter TEXT NULL,
  cv_path VARCHAR(255) NOT NULL DEFAULT '',
  cv_name VARCHAR(190) NOT NULL DEFAULT '',
  cv_size INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('new','reviewed','shortlisted','rejected') NOT NULL DEFAULT 'new',
  ip_hash CHAR(64) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_app_status (status, created_at),
  KEY idx_app_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rate-limit counters (login, forgot-password, contact form, public API).
CREATE TABLE IF NOT EXISTS rate_limits (
  rate_key CHAR(64) NOT NULL PRIMARY KEY,
  hits INT UNSIGNED NOT NULL DEFAULT 0,
  window_start DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  KEY idx_rate_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Public newsletter subscribers + 1-click unsubscribe tokens.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL DEFAULT '',
  status ENUM('active','unsubscribed') NOT NULL DEFAULT 'active',
  unsubscribe_token VARCHAR(64) NOT NULL UNIQUE,
  ip_hash CHAR(64) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_newsletter_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
