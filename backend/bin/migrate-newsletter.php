<?php
// Adds the `newsletter_subscribers` table used by the public newsletter signup
// and admin newsletter broadcast. Idempotent.
//   php bin/migrate-newsletter.php

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(190) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL DEFAULT '',
        status ENUM('active','unsubscribed') NOT NULL DEFAULT 'active',
        unsubscribe_token VARCHAR(64) NOT NULL UNIQUE,
        ip_hash CHAR(64) NOT NULL DEFAULT '',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY idx_newsletter_status (status, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

echo "Newsletter migration complete (newsletter_subscribers table ready).\n";
