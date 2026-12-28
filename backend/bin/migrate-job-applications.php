<?php
// Adds the `job_applications` table used by the career page apply form and
// the admin applications inbox (CV files live in backend/storage/cvs/).
// Idempotent: php bin/migrate-job-applications.php

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

Database::pdo()->exec(
    "CREATE TABLE IF NOT EXISTS job_applications (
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

echo "Job applications migration complete (job_applications table ready).\n";
