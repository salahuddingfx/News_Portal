<?php
/**
 * One-time browser setup page for the backend (for hosts without terminal
 * access). It is DISABLED unless SETUP_KEY is set in backend/.env.
 *
 *   SETUP_KEY=<long random string>
 *
 * Then open:  https://api.yourdomain.com/setup.php?key=<same string>
 *
 * It can:
 *   - check DB connection and folder permissions
 *   - create all tables (schema.sql) + run every idempotent migration
 *   - seed default site settings
 *   - create/reset the admin login
 *
 * Delete this file after setup is complete.
 */

declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

$configFile = __DIR__ . '/../.env';
$vendor = __DIR__ . '/../vendor/autoload.php';
if (!is_file($vendor) || !is_file(__DIR__ . '/../src/Config.php')) {
    http_response_code(500);
    echo '<!DOCTYPE html><html lang="bn"><meta charset="utf-8"><body style="font-family:sans-serif;padding:24px">';
    echo '<h1>ব্যাকএন্ড ফাইলগুলো সম্পূর্ণ নয়</h1>';
    echo '<p><code>vendor/</code> অথবা <code>src/</code> ফোল্ডার পাওয়া যায়নি। পুরো <code>backend/</code> ফোল্ডার (vendor সহ) আপলোড করুন।</p>';
    echo '</body></html>';
    exit;
}

require $vendor;
use App\Config;
use App\Database;

Config::load($configFile);

$setupKey = trim((string) Config::get('SETUP_KEY', ''));
$givenKey = isset($_GET['key']) ? (string) $_GET['key'] : (isset($_POST['key']) ? (string) $_POST['key'] : '');

function h($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

if ($setupKey === '') {
    http_response_code(403);
    echo '<!DOCTYPE html><html lang="bn"><meta charset="utf-8"><body style="font-family:sans-serif;padding:24px">';
    echo '<h1>সেটআপ পেজটি বন্ধ আছে</h1>';
    echo '<p><code>backend/.env</code> ফাইলে একটি <code>SETUP_KEY</code> লাইন যোগ করুন (যেমন <code>SETUP_KEY=ekta-lomba-random-string</code>), তারপর আবার চেষ্টা করুন।</p>';
    echo '</body></html>';
    exit;
}

if ($givenKey === '' || !hash_equals($setupKey, $givenKey)) {
    http_response_code(403);
    echo '<!DOCTYPE html><html lang="bn"><meta charset="utf-8"><body style="font-family:sans-serif;padding:24px">';
    echo '<h1>প্রবেশ অনুমোদিত নয়</h1><p>সঠিক <code>key</code> ছাড়া সেটআপ চালানো যাবে না।</p>';
    echo '</body></html>';
    exit;
}

/** Run one setup step and capture its output/errors. */
function runStep(string $label, callable $fn): array
{
    $out = '';
    $ok = true;
    ob_start();
    try {
        $fn();
    } catch (\Throwable $e) {
        $ok = false;
        echo 'ERROR: ' . $e->getMessage() . "\n";
    }
    $out = trim((string) ob_get_clean());
    return array($label, $ok, $out);
}

$results = array();
$action = isset($_POST['action']) ? (string) $_POST['action'] : '';

/** Run all install steps (tables, migrations, settings, folders). */
function runInstall(): array
{
    $out = array();
    // 1. Base tables from sql/schema.sql (CREATE TABLE IF NOT EXISTS).
    $out[] = runStep('টেবিল তৈরি (schema.sql)', function () {
        $sql = (string) file_get_contents(__DIR__ . '/../sql/schema.sql');
        $sql = preg_replace('/^\s*--.*$/m', '', $sql);
        $parts = preg_split('/;\s*(?:\r?\n|$)/', (string) $sql);
        $count = 0;
        foreach ($parts as $stmt) {
            $stmt = trim($stmt);
            if ($stmt === '') {
                continue;
            }
            Database::pdo()->exec($stmt);
            $count++;
        }
        echo "চালানো হয়েছে: {$count} টি SQL স্টেটমেন্ট\n";
    });

    // 2. Idempotent migrations (safe on both fresh and existing databases).
    $migrations = array(
        'migrate-rbac.php',
        'migrate-analytics.php',
        'migrate-auth-recovery.php',
        'migrate-user-avatar.php',
        'migrate-events.php',
        'migrate-contact-messages.php',
        'migrate-job-applications.php',
        'migrate-newsletter.php',
        'migrate-rate-limit.php',
        'migrate-media-urls.php',
    );
    foreach ($migrations as $file) {
        $path = __DIR__ . '/../bin/' . $file;
        if (!is_file($path)) {
            continue;
        }
        $out[] = runStep($file, function () use ($path) {
            $argv = array($path);
            include $path;
        });
    }

    // 3. Default settings (does not overwrite keys that already exist).
    $seed = __DIR__ . '/../bin/seed-settings.php';
    if (is_file($seed)) {
        $out[] = runStep('ডিফল্ট সেটিংস (seed-settings.php)', function () use ($seed) {
            $argv = array($seed);
            include $seed;
        });
    }

    // 4. Upload/storage folders for images, CVs and mail logs.
    $out[] = runStep('ফোল্ডার ও অনুমতি', function () {
        $dirs = array(
            __DIR__ . '/uploads',
            __DIR__ . '/../storage',
            __DIR__ . '/../storage/cvs',
        );
        foreach ($dirs as $dir) {
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
        }
        foreach ($dirs as $dir) {
            echo (is_writable($dir) ? 'লেখার অনুমতি আছে: ' : 'লেখার অনুমতি নেই (CHMOD 755/775 দিন): ') . $dir . "\n";
        }
    });

    return $out;
}

/** Create/update the admin from form fields passed in $username/$password/$display/$email. */
function runCreateAdmin(string $username, string $password, string $display, string $email): array
{
    if (!preg_match('/^[A-Za-z0-9_.-]{3,32}$/', $username)) {
        return array('অ্যাডমিন তৈরি', false, 'ইউজারনেম ৩–৩২ অক্ষরের ইংরেজি অক্ষর/সংখ্যা হতে হবে।');
    }
    if (strlen($password) < 6) {
        return array('অ্যাডমিন তৈরি', false, 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।');
    }
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('অ্যাডমিন তৈরি', false, 'ইমেইল ঠিকানা সঠিক নয়।');
    }
    $script = __DIR__ . '/../bin/create-admin.php';
    return runStep('অ্যাডমিন তৈরি', function () use ($script, $username, $password, $display, $email) {
        $argv = array($script, $username, $password, $display !== '' ? $display : 'ফোকাস এডমিন', $email);
        include $script;
    });
}

// Optional admin details from .env (for the one-click setup).
$envAdminUser = trim((string) Config::get('SETUP_ADMIN_USERNAME', ''));
$envAdminPass = (string) Config::get('SETUP_ADMIN_PASSWORD', '');
$envAdminName = trim((string) Config::get('SETUP_ADMIN_DISPLAY', ''));
$envAdminEmail = strtolower(trim((string) Config::get('SETUP_ADMIN_EMAIL', '')));

if ($action === 'auto') {
    $results = array_merge($results, runInstall());
    if ($envAdminUser === '' || $envAdminPass === '') {
        $results[] = array('অ্যাডমিন তৈরি', false, 'backend/.env ফাইলে SETUP_ADMIN_USERNAME ও SETUP_ADMIN_PASSWORD লিখুন, অথবা ধাপ ২ এর ফর্ম ব্যবহার করুন।');
    } else {
        $results[] = runCreateAdmin($envAdminUser, $envAdminPass, $envAdminName, $envAdminEmail);
    }
} elseif ($action === 'install') {
    $results = array_merge($results, runInstall());
} elseif ($action === 'admin') {
    $username = trim(isset($_POST['username']) ? (string) $_POST['username'] : '');
    $password = isset($_POST['password']) ? (string) $_POST['password'] : '';
    $display = trim(isset($_POST['display_name']) ? (string) $_POST['display_name'] : '');
    $email = strtolower(trim(isset($_POST['email']) ? (string) $_POST['email'] : ''));
    $results[] = runCreateAdmin($username, $password, $display, $email);
}

// Status checks for display.
$dbOk = false;
$dbError = '';
$counts = array('tables' => 0, 'roles' => 0, 'users' => 0, 'settings' => 0, 'posts' => 0);
try {
    Database::pdo();
    $dbOk = true;
    $counts['tables'] = (int) Database::value('SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
    foreach (array('roles', 'users', 'settings', 'posts') as $table) {
        try {
            $counts[$table] = (int) Database::value('SELECT COUNT(*) FROM ' . $table);
        } catch (\Throwable $e) {
            $counts[$table] = -1;
        }
    }
} catch (\Throwable $e) {
    $dbError = $e->getMessage();
}

$actionUrl = 'setup.php?key=' . rawurlencode($givenKey);
$uploads = realpath(__DIR__ . '/uploads');
?>
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>ব্যাকএন্ড সেটআপ — ফোকাস কক্সবাজার</title>
<style>
  body { font-family: system-ui, "Noto Sans Bengali", Arial, sans-serif; margin: 0; padding: 24px; background: #f4f5f7; color: #1f2430; }
  .wrap { max-width: 820px; margin: 0 auto; }
  .card { background: #fff; border: 1px solid #e3e5ea; border-radius: 12px; padding: 20px 22px; margin-bottom: 16px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 0 0 10px; }
  p { line-height: 1.7; margin: 6px 0; }
  table { width: 100%; border-collapse: collapse; }
  td, th { text-align: left; padding: 7px 8px; border-bottom: 1px solid #eef0f3; font-size: 14px; vertical-align: top; }
  .ok { color: #157347; font-weight: 600; }
  .bad { color: #b02a37; font-weight: 600; }
  pre { background: #f7f8fa; border: 1px solid #e3e5ea; border-radius: 8px; padding: 10px 12px; font-size: 12px; white-space: pre-wrap; word-break: break-word; margin: 8px 0 0; }
  form { margin-top: 12px; }
  label { display: block; font-size: 13px; font-weight: 600; margin: 10px 0 4px; }
  input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #cbd0d8; border-radius: 8px; font-size: 14px; }
  button { margin-top: 14px; background: #d12026; color: #fff; border: 0; border-radius: 8px; padding: 11px 18px; font-size: 14px; font-weight: 700; cursor: pointer; }
  .note { background: #fff7e6; border: 1px solid #f0d59a; border-radius: 8px; padding: 10px 12px; font-size: 13px; }
  code { background: #f1f3f5; padding: 1px 5px; border-radius: 4px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <h1>ব্যাকএন্ড সেটআপ</h1>
    <p>এই পেজটি শুধু প্রথমবার সেটআপের জন্য। কাজ শেষ হলে <code>backend/public/setup.php</code> ফাইলটি ডিলিট করে দিন।</p>
  </div>

  <?php if ($results): ?>
  <div class="card">
    <h2>ফলাফল</h2>
    <?php foreach ($results as [$label, $ok, $out]): ?>
      <p class="<?php echo $ok ? 'ok' : 'bad'; ?>"><?php echo $ok ? '✓' : '✗'; ?> <?php echo h($label); ?></p>
      <?php if ($out !== ''): ?><pre><?php echo h($out); ?></pre><?php endif; ?>
    <?php endforeach; ?>
  </div>
  <?php endif; ?>

  <div class="card">
    <h2>অবস্থা</h2>
    <table>
      <tr><th>আইটেম</th><th>ফল</th></tr>
      <tr><td>PHP সংস্করণ</td><td><?php echo h(PHP_VERSION); ?></td></tr>
      <tr><td>.env ফাইল</td><td><?php echo is_file($configFile) ? '<span class="ok">আছে</span>' : '<span class="bad">নেই</span>'; ?></td></tr>
      <tr><td>vendor/ (Composer)</td><td><?php echo is_file($vendor) ? '<span class="ok">আছে</span>' : '<span class="bad">নেই</span>'; ?></td></tr>
      <tr><td>ডাটাবেস সংযোগ</td><td><?php echo $dbOk ? '<span class="ok">ঠিক আছে</span>' : '<span class="bad">ব্যর্থ: ' . h($dbError) . '</span>'; ?></td></tr>
      <tr><td>টেবিল সংখ্যা</td><td><?php echo (int) $counts['tables']; ?> (দরকার ১২টি)</td></tr>
      <tr><td>রোল / ব্যবহারকারী / সেটিংস / খবর</td><td><?php echo (int) $counts['roles'] . ' / ' . (int) $counts['users'] . ' / ' . (int) $counts['settings'] . ' / ' . (int) $counts['posts']; ?></td></tr>
      <tr><td>uploads ফোল্ডার লেখার অনুমতি</td><td><?php echo ($uploads !== false && is_writable($uploads)) ? '<span class="ok">আছে</span>' : '<span class="bad">নেই (CHMOD 755/775 দিন)</span>'; ?></td></tr>
      <tr><td>storage ফোল্ডার লেখার অনুমতি</td><td><?php echo is_dir(__DIR__ . '/../storage') && is_writable(__DIR__ . '/../storage') ? '<span class="ok">আছে</span>' : '<span class="bad">নেই (তৈরি করুন / CHMOD 755/775)</span>'; ?></td></tr>
      <tr><td>PHP আপলোড সীমা</td><td><?php echo h(ini_get('upload_max_filesize')); ?> / <?php echo h(ini_get('post_max_size')); ?></td></tr>
    </table>
  </div>

  <div class="card">
    <h2>এক ক্লিকে সব (auto) — .env থেকে</h2>
    <p>নিচের সব ধাপ একবারে চালাবে: টেবিল, মাইগ্রেশন, ডিফল্ট সেটিংস, ফোল্ডার এবং অ্যাডমিন অ্যাকাউন্ট।</p>
    <?php if ($envAdminUser !== '' && $envAdminPass !== ''): ?>
      <p>অ্যাডমিন: <code><?php echo h($envAdminUser); ?></code><?php echo $envAdminEmail !== '' ? ' (' . h($envAdminEmail) . ')' : ''; ?> — <code>.env</code> থেকে নেওয়া হয়েছে।</p>
    <?php else: ?>
      <p class="note">অ্যাডমিনও <code>.env</code> থেকে নিতে চাইলে এগুলো যোগ করুন: <code>SETUP_ADMIN_USERNAME</code>, <code>SETUP_ADMIN_PASSWORD</code>, (ঐচ্ছিক) <code>SETUP_ADMIN_DISPLAY</code>, <code>SETUP_ADMIN_EMAIL</code>। অথবা নিচের ধাপ ২ এর ফর্ম ব্যবহার করুন।</p>
    <?php endif; ?>
    <form method="post" action="<?php echo h($actionUrl); ?>">
      <input type="hidden" name="key" value="<?php echo h($givenKey); ?>">
      <input type="hidden" name="action" value="auto">
      <button type="submit">সব একবারে সেটআপ করুন</button>
    </form>
  </div>

  <div class="card">
    <h2>ধাপ ১ — ডাটাবেস, টেবিল ও ডিফল্ট সেটিংস</h2>
    <p>আগে cPanel → MySQL Databases থেকে একটি ডাটাবেস ও ইউজার তৈরি করে <code>backend/.env</code> ফাইলে <code>DB_NAME</code>, <code>DB_USER</code>, <code>DB_PASS</code> লিখুন। তারপর নিচের বাটনে ক্লিক করুন। এটি একাধিকবার চালালেও ক্ষতি হয় না।</p>
    <form method="post" action="<?php echo h($actionUrl); ?>">
      <input type="hidden" name="key" value="<?php echo h($givenKey); ?>">
      <input type="hidden" name="action" value="install">
      <button type="submit">ধাপ ১ চালান</button>
    </form>
  </div>

  <div class="card">
    <h2>ধাপ ২ — অ্যাডমিন লগইন তৈরি করুন</h2>
    <p>নতুন অ্যাডমিন বানাবে, অথবা একই ইউজারনেম দিলে পাসওয়ার্ড বদলে দেবে।</p>
    <form method="post" action="<?php echo h($actionUrl); ?>">
      <input type="hidden" name="key" value="<?php echo h($givenKey); ?>">
      <input type="hidden" name="action" value="admin">
      <label for="username">ইউজারনেম</label>
      <input id="username" name="username" value="admin" required maxlength="32">
      <label for="password">পাসওয়ার্ড (অন্তত ৬ অক্ষর)</label>
      <input id="password" name="password" type="password" required minlength="6">
      <label for="display_name">প্রদর্শিত নাম (ঐচ্ছিক)</label>
      <input id="display_name" name="display_name" placeholder="ফোকাস এডমিন">
      <label for="email">ইমেইল (ঐচ্ছিক — পাসওয়ার্ড ভুলে গেলে রিসেট লিংকের জন্য)</label>
      <input id="email" name="email" type="email">
      <button type="submit">অ্যাডমিন তৈরি / আপডেট করুন</button>
    </form>
  </div>

  <div class="card note">
    <strong>মনে রাখবেন:</strong> সব ধাপ শেষ হলে এই <code>setup.php</code> ফাইলটি ডিলিট করে দিন এবং <code>backend/.env</code> থেকে <code>SETUP_KEY</code> লাইনটিও মুছে ফেলুন।
  </div>
</div>
</body>
</html>
