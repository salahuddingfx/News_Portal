<?php
// Seed the first admin user: php bin/create-admin.php <username> <password> [display name] [email]
// Default (no args): admin / Salah5537 — CHANGE IT after first login.

declare(strict_types=1);

use App\Config;
use App\Database;
use App\Rbac;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

// The admin role (superuser) must exist — created by the schema/migration.
$adminRoleId = null;
try {
    $adminRoleId = Database::value("SELECT id FROM roles WHERE slug = 'admin'");
    if ($adminRoleId === null) {
        Database::query(
            "INSERT INTO roles (name, slug, description, permissions, is_system) VALUES (?, 'admin', ?, ?, 1)",
            array('অ্যাডমিন', 'সব অনুমতি — সিস্টেম রোল, পরিবর্তন করা যায় না', json_encode(Rbac::allPermissions(), JSON_UNESCAPED_UNICODE))
        );
        $adminRoleId = Database::pdo()->lastInsertId();
    }
} catch (\PDOException $e) {
    fwrite(STDERR, "roles table missing — run: php bin/migrate-rbac.php\n");
    exit(1);
}
$adminRoleId = (int) $adminRoleId;

$username = isset($argv[1]) ? trim($argv[1]) : 'admin';
$password = isset($argv[2]) ? $argv[2] : 'Salah5537';
$displayName = isset($argv[3]) ? trim($argv[3]) : 'ফোকাস এডমিন';
$email = isset($argv[4]) ? strtolower(trim($argv[4])) : '';

if ($username === '' || $password === '') {
    fwrite(STDERR, "Usage: php bin/create-admin.php <username> <password> [display name] [email]\n");
    exit(1);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Invalid email address: $email\n");
    exit(1);
}

$existing = Database::one('SELECT id, email FROM users WHERE username = ?', array($username));
$hash = password_hash($password, PASSWORD_DEFAULT);

if ($existing) {
    $emailToSave = $email !== '' ? $email : ($existing['email'] !== null ? (string) $existing['email'] : null);
    Database::query(
        'UPDATE users SET password_hash = ?, display_name = ?, email = ?, role_id = ?, is_active = 1 WHERE id = ?',
        array($hash, $displayName, $emailToSave, $adminRoleId, $existing['id'])
    );
    echo "Updated existing user '$username' (admin role).\n";
} else {
    Database::query(
        'INSERT INTO users (username, password_hash, display_name, email, role_id, is_active) VALUES (?, ?, ?, ?, ?, 1)',
        array($username, $hash, $displayName, $email !== '' ? $email : null, $adminRoleId)
    );
    echo "Created user '$username' (admin role).\n";
}
$currentEmail = $existing ? ($email !== '' ? $email : $emailToSave) : ($email !== '' ? $email : null);
if (empty($currentEmail)) {
    echo "Tip: set an email from Profile/Users (or pass it as the 4th argument) so forgot-password can send reset links.\n";
}

echo "Login at /admin/login\n";
