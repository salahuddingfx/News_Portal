<?php
// Adds the `visits` table used by visitor analytics. Idempotent.
//   php bin/migrate-analytics.php

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS visits (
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

echo "Analytics migration complete (visits table ready).\n";
