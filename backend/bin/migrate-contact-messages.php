<?php
// Adds the `contact_messages` table used by the public contact form and the
// admin inbox (also creates `rate_limits` if missing). Idempotent.
//   php bin/migrate-contact-messages.php

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS contact_messages (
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS rate_limits (
        rate_key CHAR(64) NOT NULL PRIMARY KEY,
        hits INT UNSIGNED NOT NULL DEFAULT 0,
        window_start DATETIME NOT NULL,
        expires_at DATETIME NOT NULL,
        KEY idx_rate_expiry (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

echo "Contact messages migration complete (contact_messages + rate_limits tables ready).\n";
