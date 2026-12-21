<?php
// CLI password reset fallback (for when SMTP/mail is unavailable).
//   php bin/reset-password.php <username> <new-password>
// Updates the password, clears reset tokens and revokes every active session.

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$username = isset($argv[1]) ? trim((string) $argv[1]) : '';
$password = isset($argv[2]) ? (string) $argv[2] : '';

if ($username === '' || $password === '') {
    fwrite(STDERR, "Usage: php bin/reset-password.php <username> <new-password>\n");
    exit(1);
}
if (strlen($password) < 6) {
    fwrite(STDERR, "Password must be at least 6 characters.\n");
    exit(1);
}

$user = Database::one('SELECT id FROM users WHERE username = ?', array($username));
if (!$user) {
    fwrite(STDERR, "User '$username' not found.\n");
    exit(1);
}

$userId = (int) $user['id'];
Database::query(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    array(password_hash($password, PASSWORD_DEFAULT), $userId)
);
Database::query('DELETE FROM password_resets WHERE user_id = ?', array($userId));
Database::query('DELETE FROM auth_tokens WHERE user_id = ?', array($userId));

echo "Password reset for '$username'; all sessions revoked.\n";
