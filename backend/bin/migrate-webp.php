<?php
// Converts existing raster uploads under public/uploads to WebP and updates
// every reference (posts, settings, user avatars). Idempotent: already-WebP,
// SVG and GIF files are skipped.
//   php bin/migrate-webp.php

declare(strict_types=1);

use App\Config;
use App\Database;
use App\Media;
use App\Settings;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$uploadsDir = realpath(__DIR__ . '/../public/uploads');
if ($uploadsDir === false) {
    fwrite(STDERR, "uploads directory not found\n");
    exit(1);
}

$replacements = array();
$converted = 0;
$failed = 0;

$iterator = new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($uploadsDir, FilesystemIterator::SKIP_DOTS)
);
foreach ($iterator as $file) {
    /** @var SplFileInfo $file */
    if (!$file->isFile()) {
        continue;
    }
    $path = $file->getPathname();
    $final = Media::convertToWebp($path);
    if ($final !== $path) {
        $oldRel = str_replace($uploadsDir . '/', '', $path);
        $newRel = str_replace($uploadsDir . '/', '', $final);
        $replacements[$oldRel] = $newRel;
        $converted++;
    } else {
        $ext = strtolower($file->getExtension());
        if (in_array($ext, array('jpg', 'jpeg', 'png'), true)) {
            $failed++;
        }
    }
}

$replacePath = function ($value) use ($replacements) {
    if (!is_string($value) || $value === '' || !$replacements) {
        return $value;
    }
    return str_replace(array_keys($replacements), array_values($replacements), $value);
};

$replaceDeep = null;
$replaceDeep = function ($value) use (&$replaceDeep, $replacePath) {
    if (is_array($value)) {
        foreach ($value as $key => $item) {
            $value[$key] = $replaceDeep($item);
        }
        return $value;
    }
    return $replacePath($value);
};

$postsChanged = 0;
foreach (Database::all('SELECT id, image, content FROM posts') as $post) {
    $image = $replacePath((string) $post['image']);
    $content = $replacePath((string) $post['content']);
    if ($image !== $post['image'] || $content !== $post['content']) {
        Database::query(
            'UPDATE posts SET image = ?, content = ? WHERE id = ?',
            array($image, $content, (int) $post['id'])
        );
        $postsChanged++;
    }
}

$settingsChanged = 0;
foreach (Database::all('SELECT skey, svalue FROM settings') as $row) {
    $decoded = json_decode((string) $row['svalue'], true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        continue;
    }
    $updated = $replaceDeep($decoded);
    $encoded = json_encode($updated, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded !== $row['svalue']) {
        Database::query('UPDATE settings SET svalue = ? WHERE skey = ?', array($encoded, $row['skey']));
        $settingsChanged++;
    }
}

$usersChanged = 0;
foreach (Database::all('SELECT id, avatar FROM users') as $user) {
    $avatar = $replacePath((string) $user['avatar']);
    if ($avatar !== $user['avatar']) {
        Database::query('UPDATE users SET avatar = ? WHERE id = ?', array($avatar, (int) $user['id']));
        $usersChanged++;
    }
}

Settings::flush();

echo "Converted files: $converted\n";
if ($failed > 0) {
    echo "Skipped (could not convert): $failed\n";
}
echo "Updated posts: $postsChanged, settings: $settingsChanged, users: $usersChanged\n";
