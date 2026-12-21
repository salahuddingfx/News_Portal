<?php
// Adds users.avatar (profile photo path) to an existing focus_cms database.
// Idempotent: safe to run more than once.
//   php bin/migrate-user-avatar.php
//
// The avatar stores a root-relative upload path (`/uploads/YYYY/MM/…`) so the
// admin resolves it via its configured API base URL.

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$pdo = Database::pdo();

$columns = array();
foreach (Database::all('SHOW COLUMNS FROM users') as $col) {
    $columns[$col['Field']] = true;
}
if (!isset($columns['avatar'])) {
    $pdo->exec("ALTER TABLE users ADD COLUMN avatar VARCHAR(600) NOT NULL DEFAULT '' AFTER email");
    echo "Added users.avatar\n";
} else {
    echo "users.avatar already exists\n";
}

echo "User avatar migration complete.\n";
