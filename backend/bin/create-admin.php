<?php
// Seed the first admin user: php bin/create-admin.php <username> <password>
// Default (no args): admin / Salah5537 — CHANGE IT after first login.

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$username = isset($argv[1]) ? trim($argv[1]) : 'admin';
$password = isset($argv[2]) ? $argv[2] : 'Salah5537';
$displayName = isset($argv[3]) ? trim($argv[3]) : 'ফোকাস এডমিন';

if ($username === '' || $password === '') {
    fwrite(STDERR, "Usage: php bin/create-admin.php <username> <password> [display name]\n");
    exit(1);
}

$existing = Database::one('SELECT id FROM users WHERE username = ?', array($username));
$hash = password_hash($password, PASSWORD_DEFAULT);

if ($existing) {
    Database::query(
        'UPDATE users SET password_hash = ?, display_name = ? WHERE id = ?',
        array($hash, $displayName, $existing['id'])
    );
    echo "Updated existing user '$username'.\n";
} else {
    Database::query(
        'INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)',
        array($username, $hash, $displayName)
    );
    echo "Created user '$username'.\n";
}

echo "Login at /admin/login\n";
