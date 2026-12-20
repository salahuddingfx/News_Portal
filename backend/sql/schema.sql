-- Custom CMS schema for The Focus Cox's Bazar (PHP Slim + MySQL/MariaDB)
-- Import with: mysql -u root -p focus_cms < sql/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(128) NOT NULL DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bearer tokens for the React admin panel (stateless, cross-origin safe).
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
