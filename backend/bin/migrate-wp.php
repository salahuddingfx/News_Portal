<?php
// Migrate WordPress content into focus_cms: php bin/migrate-wp.php
// Pulls published posts + categories from the WP REST API and inserts them,
// keeping WP ids (wp_id) so /article/<id> URLs stay identical.

declare(strict_types=1);

use App\Config;
use App\Database;

require __DIR__ . '/../vendor/autoload.php';
Config::load(__DIR__ . '/../.env');

$base = rtrim((string) Config::get('WP_API_URL', 'https://focuscoxsbazar.com/wp-json/wp/v2'), '/');

/** Junk posts deleted from the site but still in WordPress (same list as src/lib/wp.ts). */
$excluded = array(1, 184, 196, 203, 205, 208, 210, 212, 214, 216, 223, 225, 227, 229, 231, 233, 243, 245, 247, 249, 251, 254, 257, 260, 263);

function get_json(string $url)
{
    $ctx = stream_context_create(array('http' => array('timeout' => 30, 'header' => "User-Agent: focus-cms-migrator\r\n")));
    $raw = @file_get_contents($url, false, $ctx);
    if ($raw === false) {
        return null;
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : null;
}

function clean_html(string $html): string
{
    // Keep WP's rendered HTML as-is (frontend renders it), just normalise newlines.
    return trim($html);
}

function strip_to_text(string $html): string
{
    $text = html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim(preg_replace('/\s+/u', ' ', $text));
}

/* ------------------------------ categories ------------------------------ */

echo "Fetching categories…\n";
$terms = array();
for ($page = 1; $page <= 5; $page++) {
    $batch = get_json($base . "/categories?per_page=100&page=$page&_fields=id,name,slug,description");
    if (!$batch) {
        break;
    }
    $terms = array_merge($terms, $batch);
    if (count($batch) < 100) {
        break;
    }
}

$catIdMap = array(); // wp term id -> local categories.id
foreach ($terms as $term) {
    // Skip only WP's real default "Uncategorized" (id 1 here is আন্তর্জাতিক — a real category).
    if (strtolower((string) ($term['slug'] ?? '')) === 'uncategorized') {
        continue;
    }
    $slug = rawurldecode((string) $term['slug']);
    $name = trim((string) $term['name'], " \t\n\r\0\x0B,"); // WP has a "মেধাবৃত্তি," with trailing comma
    $found = Database::one('SELECT id FROM categories WHERE wp_id = ? OR slug = ?', array((int) $term['id'], $slug));
    if ($found) {
        Database::query('UPDATE categories SET wp_id = ?, name = ? WHERE id = ?', array((int) $term['id'], $name, $found['id']));
        $catIdMap[(int) $term['id']] = (int) $found['id'];
        continue;
    }
    Database::query(
        'INSERT INTO categories (wp_id, name, slug, meta_description) VALUES (?, ?, ?, ?)',
        array((int) $term['id'], $name, $slug, isset($term['description']) ? (string) $term['description'] : '')
    );
    $catIdMap[(int) $term['id']] = (int) Database::pdo()->lastInsertId();
    echo "  + category $name\n";
}

/* -------------------------------- posts -------------------------------- */

echo "Fetching posts…\n";
$posts = array();
for ($page = 1; $page <= 10; $page++) {
    // NB: this WP build strips _embedded when _fields is used — fetch full posts.
    $batch = get_json($base . "/posts?per_page=100&page=$page&status=publish&_embed=wp:featuredmedia,wp:term,author");
    if (!$batch) {
        break;
    }
    $posts = array_merge($posts, $batch);
    if (count($batch) < 100) {
        break;
    }
}

$inserted = 0;
$skipped = 0;
$images = 0;

/** Download a WP upload into the Next.js public dir so the site never hotlinks WP. */
function grab_image(string $url): string
{
    if ($url === '') {
        return '';
    }
    $publicDir = realpath(__DIR__ . '/../../public');
    if ($publicDir === false) {
        return $url;
    }
    $ext = strtolower(pathinfo((string) parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION));
    if (!in_array($ext, array('jpg', 'jpeg', 'png', 'webp', 'gif'), true)) {
        $ext = 'jpg';
    }
    $name = preg_replace('/[^A-Za-z0-9_-]/', '', basename((string) parse_url($url, PHP_URL_PATH)));
    $name = preg_replace('/-+/', '-', (string) $name);
    $name = trim((string) $name, '-');
    if ($name === '') {
        $name = 'wp-' . substr(md5($url), 0, 10);
    }
    $name = substr($name, 0, 60) . '.' . $ext;
    $rel = '/media/focus/wp/' . $name;
    $dest = $publicDir . $rel;
    if (is_file($dest) && filesize($dest) > 0) {
        return $rel;
    }
    $ctx = stream_context_create(array('http' => array('timeout' => 45, 'header' => "User-Agent: focus-cms-migrator\r\n")));
    // Encode each path segment (WP filenames may contain Bengali chars).
    $parts = parse_url($url);
    $encoded = (isset($parts['scheme']) ? $parts['scheme'] . '://' : '')
        . ($parts['host'] ?? '')
        . (isset($parts['port']) ? ':' . $parts['port'] : '')
        . implode('/', array_map('rawurlencode', explode('/', (string) ($parts['path'] ?? ''))))
        . (isset($parts['query']) ? '?' . $parts['query'] : '');
    $binary = @file_get_contents($encoded, false, $ctx);
    if ($binary === false || strlen($binary) < 500) {
        echo "    ! image download failed: $url\n";
        return '';
    }
    if (!is_dir(dirname($dest))) {
        mkdir(dirname($dest), 0775, true);
    }
    file_put_contents($dest, $binary);
    return $rel;
}

/** featured_media id -> local /media/focus/wp/... path (cached). */
$mediaCache = array();
function media_local(int $mediaId): string
{
    global $mediaCache, $base;
    if ($mediaId <= 0) {
        return '';
    }
    if (isset($mediaCache[$mediaId])) {
        return $mediaCache[$mediaId];
    }
    $info = get_json($base . "/media/$mediaId?_fields=source_url,alt_text");
    $source = $info['source_url'] ?? '';
    $local = $source !== '' ? grab_image($source) : '';
    $mediaCache[$mediaId] = $local;
    return $local;
}

foreach ($posts as $post) {
    $wpId = (int) $post['id'];
    if (in_array($wpId, $excluded, true)) {
        $skipped++;
        continue;
    }

    $existing = Database::one('SELECT id, image FROM posts WHERE wp_id = ?', array($wpId));
    $featuredId = (int) ($post['featured_media'] ?? 0);

    $termsFlat = array();
    foreach (isset($post['_embedded']['wp:term']) ? $post['_embedded']['wp:term'] : array() as $group) {
        foreach ($group as $t) {
            $termsFlat[] = $t;
        }
    }
    $categoryTerm = null;
    $tagNames = array();
    foreach ($termsFlat as $t) {
        if (isset($t['taxonomy']) && $t['taxonomy'] === 'category' && $categoryTerm === null) {
            $categoryTerm = $t;
        }
        if (isset($t['taxonomy']) && $t['taxonomy'] === 'post_tag') {
            $tagNames[] = (string) $t['name'];
        }
    }
    $localCatId = $categoryTerm && isset($catIdMap[(int) $categoryTerm['id']]) ? $catIdMap[(int) $categoryTerm['id']] : null;

    $image = '';
    if ($featuredId > 0) {
        $image = media_local($featuredId);
        if ($image !== '') {
            $images++;
        }
    }

    $title = strip_to_text((string) ($post['title']['rendered'] ?? ''));
    $excerpt = strip_to_text((string) ($post['excerpt']['rendered'] ?? ''));
    $content = clean_html((string) ($post['content']['rendered'] ?? ''));
    $author = (string) ($post['_embedded']['author'][0]['name'] ?? '');

    if ($existing) {
        // Re-sync category/tags/author/excerpt (earlier runs had no embed data).
        Database::query(
            'UPDATE posts SET title = ?, excerpt = ?, content = ?, category_id = ?, tags = ?, author = ?,
             image = CASE WHEN ? <> "" THEN ? ELSE image END,
             image_alt = CASE WHEN ? <> "" THEN ? ELSE image_alt END
             WHERE id = ?',
            array(
                $title, $excerpt, $content, $localCatId, implode(', ', $tagNames),
                $author !== '' ? $author : 'ফোকাস প্রতিবেদক',
                $image, $image,
                $image, $title,
                $existing['id'],
            )
        );
        continue;
    }

    Database::query(
        'INSERT INTO posts (wp_id, title, slug, excerpt, content, image, image_alt, category_id, tags, author, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        array(
            $wpId,
            $title,
            rawurldecode((string) ($post['slug'] ?? '')),
            $excerpt,
            $content,
            $image,
            $title,
            $localCatId,
            implode(', ', $tagNames),
            $author !== '' ? $author : 'ফোকাস প্রতিবেদক',
            'publish',
            str_replace('T', ' ', substr((string) $post['date'], 0, 19)),
        )
    );
    $inserted++;
    echo "  + post $wpId  $title" . ($image !== '' ? '  [img]' : '') . "\n";
}

// Fix percent-encoded category slugs from the first run (MariaDB has no RAWURLDECODE).
foreach (Database::all('SELECT id, slug FROM categories WHERE slug LIKE ?', array('%\\%%')) as $row) {
    $decoded = rawurldecode((string) $row['slug']);
    if ($decoded !== $row['slug']) {
        Database::query('UPDATE categories SET slug = ? WHERE id = ?', array($decoded, $row['id']));
    }
}

echo "\nDone. categories: " . count($catIdMap) . ", posts inserted: $inserted, junk skipped: $skipped, images: $images\n";
