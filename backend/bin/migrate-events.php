<?php
// Adds the `events` outbox table used by the SSE live-update streams.
// Idempotent: safe to run more than once.
//   php bin/migrate-events.php

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS events (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        type VARCHAR(80) NOT NULL,
        entity VARCHAR(40) NOT NULL DEFAULT '',
        entity_id VARCHAR(80) NOT NULL DEFAULT '',
        payload LONGTEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_event_time (created_at),
        KEY idx_event_type (type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

echo "Events migration complete (events table ready).\n";
