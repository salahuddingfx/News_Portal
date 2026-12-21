<?php
// Converts stored absolute upload URLs (old APP_BASE_URL/uploads/… values)
// to portable root-relative `/uploads/…` paths. Idempotent.
//   php bin/migrate-media-urls.php

declare(strict_types=1);

use App\Config;
use App\Database;
use App\Media;
use App\Settings;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$settingsChanged = 0;
foreach (Database::all('SELECT skey, svalue FROM settings') as $row) {
    $decoded = json_decode((string) $row['svalue'], true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        continue;
    }
    $normalized = Media::normalize($decoded);
    $encoded = json_encode($normalized, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded !== $row['svalue']) {
        Database::query('UPDATE settings SET svalue = ? WHERE skey = ?', array($encoded, $row['skey']));
        $settingsChanged++;
    }
}

$postsChanged = 0;
foreach (Database::all('SELECT id, image, content FROM posts') as $post) {
    $image = Media::normalizeString((string) $post['image']);
    $content = Media::normalizeString((string) $post['content']);
    if ($image !== $post['image'] || $content !== $post['content']) {
        Database::query('UPDATE posts SET image = ?, content = ? WHERE id = ?', array($image, $content, (int) $post['id']));
        $postsChanged++;
    }
}

Settings::flush();
echo "Media URL migration complete ({$settingsChanged} settings rows, {$postsChanged} posts updated).\n";
