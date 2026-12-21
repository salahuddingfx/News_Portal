<?php
// Upgrade an existing focus_cms database with RBAC (roles, user roles/active).
// Idempotent: safe to run more than once.
//   php bin/migrate-rbac.php
//
// - Creates the `roles` table.
// - Adds users.role_id / users.is_active / users.last_login_at (+ FK).
// - Seeds the admin (system), editor and author roles if missing.
// - Assigns every existing user without a role to the admin role.

declare(strict_types=1);

use App\Config;
use App\Database;
use App\Rbac;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$pdo = Database::pdo();

/* 1. roles table */
$pdo->exec(
    "CREATE TABLE IF NOT EXISTS roles (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(64) NOT NULL,
        slug VARCHAR(80) NOT NULL,
        description VARCHAR(255) NOT NULL DEFAULT '',
        permissions LONGTEXT NOT NULL,
        is_system TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_role_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
);

/* 2. users columns (added individually so partial runs recover) */
$columns = array();
foreach (Database::all('SHOW COLUMNS FROM users') as $col) {
    $columns[$col['Field']] = true;
}

if (!isset($columns['role_id'])) {
    $pdo->exec('ALTER TABLE users ADD COLUMN role_id INT UNSIGNED NULL AFTER display_name');
    echo "Added users.role_id\n";
}
if (!isset($columns['is_active'])) {
    $pdo->exec('ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role_id');
    echo "Added users.is_active\n";
}
if (!isset($columns['last_login_at'])) {
    $pdo->exec('ALTER TABLE users ADD COLUMN last_login_at DATETIME NULL AFTER is_active');
    echo "Added users.last_login_at\n";
}

$indexes = array();
foreach (Database::all('SHOW INDEX FROM users') as $idx) {
    $indexes[$idx['Key_name']] = true;
}
if (!isset($indexes['idx_user_role'])) {
    $pdo->exec('ALTER TABLE users ADD KEY idx_user_role (role_id)');
    echo "Added users index idx_user_role\n";
}
$fkExists = (int) Database::value(
    "SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
       AND CONSTRAINT_NAME = 'fk_user_role' AND CONSTRAINT_TYPE = 'FOREIGN KEY'"
);
if (!$fkExists) {
    try {
        $pdo->exec('ALTER TABLE users ADD CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE SET NULL');
        echo "Added users FK fk_user_role\n";
    } catch (\PDOException $e) {
        // Some shared hosts reuse a different FK name; uniqueness of the
        // role link is already checked in the API.
        echo "Skipped FK fk_user_role: " . $e->getMessage() . "\n";
    }
}

/* 3. Seed roles */
$all = Rbac::allPermissions();
$seeds = array(
    array(
        'name' => 'অ্যাডমিন',
        'slug' => 'admin',
        'description' => 'সব অনুমতি — সিস্টেম রোল, পরিবর্তন করা যায় না',
        'permissions' => $all,
        'is_system' => 1,
    ),
    array(
        'name' => 'সম্পাদক',
        'slug' => 'editor',
        'description' => 'খবর, ক্যাটাগরি ও সেটিংস পরিচালনা',
        'permissions' => array(
            'dashboard.view', 'posts.view', 'posts.create', 'posts.edit', 'posts.delete',
            'categories.manage', 'settings.manage',
        ),
        'is_system' => 0,
    ),
    array(
        'name' => 'প্রতিবেদক',
        'slug' => 'author',
        'description' => 'নতুন খবর লেখা ও নিজের খবর সম্পাদনা',
        'permissions' => array('dashboard.view', 'posts.view', 'posts.create', 'posts.edit'),
        'is_system' => 0,
    ),
);

foreach ($seeds as $seed) {
    $existing = Database::one('SELECT id FROM roles WHERE slug = ?', array($seed['slug']));
    if ($existing) {
        echo "Role '{$seed['slug']}' already exists.\n";
        continue;
    }
    Database::query(
        'INSERT INTO roles (name, slug, description, permissions, is_system) VALUES (?, ?, ?, ?, ?)',
        array(
            $seed['name'],
            $seed['slug'],
            $seed['description'],
            json_encode($seed['permissions'], JSON_UNESCAPED_UNICODE),
            $seed['is_system'],
        )
    );
    echo "Created role '{$seed['slug']}'.\n";
}

/* 4. Assign users without a role to admin (existing logins keep full access) */
$adminRoleId = (int) Database::value("SELECT id FROM roles WHERE slug = 'admin'");
$orphans = (int) Database::value('SELECT COUNT(*) FROM users WHERE role_id IS NULL');
if ($orphans > 0) {
    Database::query('UPDATE users SET role_id = ? WHERE role_id IS NULL', array($adminRoleId));
    echo "Assigned {$orphans} existing user(s) to the admin role.\n";
}

echo "RBAC migration complete.\n";
