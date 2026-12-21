<?php
// Adds password recovery support to an existing focus_cms database.
// Idempotent: safe to run more than once.
//   php bin/migrate-auth-recovery.php
//
// - Adds users.email (+ unique index) for reset-link delivery.
// - Creates the `password_resets` table (sha256-hashed, 30-minute tokens).

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$pdo = Database::pdo();

/* 1. users.email column */
$columns = array();
foreach (Database::all('SHOW COLUMNS FROM users') as $col) {
    $columns[$col['Field']] = true;
}
if (!isset($columns['email'])) {
    $pdo->exec('ALTER TABLE users ADD COLUMN email VARCHAR(190) NULL AFTER display_name');
    echo "Added users.email\n";
}

$indexes = array();
foreach (Database::all('SHOW INDEX FROM users') as $idx) {
    $indexes[$idx['Key_name']] = true;
}
if (!isset($indexes['uniq_user_email'])) {
    try {
        $pdo->exec('ALTER TABLE users ADD UNIQUE KEY uniq_user_email (email)');
        echo "Added users unique index uniq_user_email\n";
    } catch (\PDOException $e) {
        echo "Skipped uniq_user_email: " . $e->getMessage() . "\n";
    }
}

/* 2. password_resets table */
$pdo->exec(
    "CREATE TABLE IF NOT EXISTS password_resets (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        token_hash CHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_reset_token (token_hash),
        KEY idx_reset_user (user_id),
        CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);
echo "Ensured password_resets table.\n";

echo "Auth recovery migration complete.\n";
