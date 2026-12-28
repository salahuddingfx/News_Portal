<?php
// Adds the `rate_limits` table used by login/contact/API rate limits. Idempotent.
//   php bin/migrate-rate-limit.php

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS rate_limits (
        rate_key CHAR(64) NOT NULL PRIMARY KEY,
        hits INT UNSIGNED NOT NULL DEFAULT 0,
        window_start DATETIME NOT NULL,
        expires_at DATETIME NOT NULL,
        KEY idx_rate_expiry (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

echo "Rate limit migration complete (rate_limits table ready).\n";
