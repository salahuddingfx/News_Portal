<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Visitor tracking + aggregated analytics for the admin dashboard.
 *
 * Page views are posted by the Next.js site through its `/api/track` route
 * handler (which adds Vercel/Cloudflare geo headers and the visitor IP).
 * Raw IPs are never stored: only a per-day sha256 hash (IP + UA + date) and a
 * repeat-view guard (same visitor + path within 30 minutes is ignored).
 */
class Visits
{
    /**
     * Record one page view from a public request body:
     * {path, referrer?, ip?, country?, region?, city?}
     *
     * @return array{counted?: bool, reason?: string, error?: string}
     */
    public static function record(Request $request, array $body)
    {
        $path = trim(isset($body['path']) ? (string) $body['path'] : '');
        if ($path === '' || $path[0] !== '/' || strlen($path) > 255) {
            return array('error' => 'পাথ সঠিক নয়।');
        }
        if (strpos($path, '/api/') === 0 || strpos($path, '/_next/') === 0) {
            return array('counted' => false, 'reason' => 'ignored');
        }

        $userAgent = $request->getHeaderLine('User-Agent');
        if (preg_match('/bot|crawler|spider|slurp|facebookexternalhit|bingpreview/i', $userAgent)) {
            return array('counted' => false, 'reason' => 'bot');
        }

        $ip = trim(isset($body['ip']) ? (string) $body['ip'] : '');
        if ($ip === '') {
            $ip = self::clientIp($request);
        }
        $today = (string) Database::value('SELECT CURDATE()');
        $visitor = hash('sha256', $ip . '|' . $userAgent . '|' . $today);

        // Refresh / duplicate navigation of the same page by the same visitor
        // within 30 minutes counts once (also absorbs React double-effects).
        $recent = (int) Database::value(
            'SELECT COUNT(*) FROM visits
             WHERE visitor_hash = ? AND path = ? AND created_at > (NOW() - INTERVAL 30 MINUTE)',
            array($visitor, $path)
        );
        if ($recent > 0) {
            return array('counted' => false, 'reason' => 'duplicate');
        }

        list($postId, $category) = self::resolvePath($path);

        $referrer = trim(isset($body['referrer']) ? (string) $body['referrer'] : '');
        if (strlen($referrer) > 255) {
            $referrer = substr($referrer, 0, 255);
        }

        Database::query(
            'INSERT INTO visits (visitor_hash, path, post_id, category, country, region, city, referrer, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
            array(
                $visitor,
                $path,
                $postId,
                $category,
                self::cleanGeo(isset($body['country']) ? $body['country'] : '', 64),
                self::cleanGeo(isset($body['region']) ? $body['region'] : '', 128),
                self::cleanGeo(isset($body['city']) ? $body['city'] : '', 128),
                $referrer,
            )
        );

        return array('counted' => true);
    }

    /**
     * Dashboard analytics for the last N days (1–90, default 14):
     * summary totals, daily trend, hot topics/posts and location breakdown.
     */
    public static function analytics($days)
    {
        $days = (int) $days;
        if ($days < 1) {
            $days = 14;
        }
        if ($days > 90) {
            $days = 90;
        }

        $todayDb = (string) Database::value('SELECT CURDATE()');
        $startDb = date('Y-m-d', strtotime($todayDb . ' -' . ($days - 1) . ' days'));
        $rangeStart = $startDb . ' 00:00:00';
        $todayStart = $todayDb . ' 00:00:00';

        $summary = array(
            'totalViews' => (int) Database::value('SELECT COUNT(*) FROM visits'),
            'totalVisitors' => (int) Database::value('SELECT COUNT(DISTINCT visitor_hash) FROM visits'),
            'todayViews' => (int) Database::value('SELECT COUNT(*) FROM visits WHERE created_at >= ?', array($todayStart)),
            'todayVisitors' => (int) Database::value('SELECT COUNT(DISTINCT visitor_hash) FROM visits WHERE created_at >= ?', array($todayStart)),
            'rangeViews' => (int) Database::value('SELECT COUNT(*) FROM visits WHERE created_at >= ?', array($rangeStart)),
            'rangeVisitors' => (int) Database::value('SELECT COUNT(DISTINCT visitor_hash) FROM visits WHERE created_at >= ?', array($rangeStart)),
        );

        /* Daily trend (all days in range filled with zeros) */
        $byDay = array();
        $rows = Database::all(
            'SELECT DATE(created_at) AS d, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
             FROM visits WHERE created_at >= ? GROUP BY DATE(created_at)',
            array($rangeStart)
        );
        foreach ($rows as $row) {
            $byDay[(string) $row['d']] = array(
                'views' => (int) $row['views'],
                'visitors' => (int) $row['visitors'],
            );
        }
        $trend = array();
        for ($i = 0; $i < $days; $i++) {
            $d = date('Y-m-d', strtotime($startDb . ' +' . $i . ' day'));
            $trend[] = array(
                'date' => $d,
                'views' => isset($byDay[$d]) ? $byDay[$d]['views'] : 0,
                'visitors' => isset($byDay[$d]) ? $byDay[$d]['visitors'] : 0,
            );
        }

        /* Hot topics — most-read categories / topic pages */
        $hotTopics = array();
        foreach (Database::all(
            "SELECT category, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
             FROM visits
             WHERE category <> '' AND created_at >= ?
             GROUP BY category ORDER BY views DESC, category ASC LIMIT 8",
            array($rangeStart)
        ) as $row) {
            $hotTopics[] = array(
                'category' => (string) $row['category'],
                'views' => (int) $row['views'],
                'visitors' => (int) $row['visitors'],
            );
        }

        /* Hot posts — most-read articles */
        $hotPosts = array();
        foreach (Database::all(
            "SELECT v.post_id, COUNT(*) AS views, COUNT(DISTINCT v.visitor_hash) AS visitors,
                    COALESCE(NULLIF(p.title, ''), CONCAT('খবর #', v.post_id)) AS title
             FROM visits v LEFT JOIN posts p ON p.wp_id = v.post_id
             WHERE v.post_id IS NOT NULL AND v.created_at >= ?
             GROUP BY v.post_id, p.title ORDER BY views DESC, v.post_id ASC LIMIT 8",
            array($rangeStart)
        ) as $row) {
            $hotPosts[] = array(
                'postId' => (int) $row['post_id'],
                'title' => (string) $row['title'],
                'views' => (int) $row['views'],
                'visitors' => (int) $row['visitors'],
            );
        }

        /* Location-wise visitors (country/region/city from edge geo headers) */
        $locations = array();
        foreach (Database::all(
            'SELECT country, region, city, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
             FROM visits WHERE created_at >= ?
             GROUP BY country, region, city ORDER BY views DESC LIMIT 8',
            array($rangeStart)
        ) as $row) {
            $locations[] = array(
                'country' => (string) $row['country'],
                'region' => (string) $row['region'],
                'city' => (string) $row['city'],
                'views' => (int) $row['views'],
                'visitors' => (int) $row['visitors'],
            );
        }

        return array(
            'days' => $days,
            'summary' => $summary,
            'trend' => $trend,
            'hotTopics' => $hotTopics,
            'hotPosts' => $hotPosts,
            'locations' => $locations,
        );
    }

    /* ------------------------------ helpers ------------------------------ */

    /**
     * Derive the article id + category/topic name from a site path.
     *
     * @return array{0: int|null, 1: string}
     */
    private static function resolvePath($path)
    {
        if (preg_match('#^/article/(\d+)#', $path, $m)) {
            $postId = (int) $m[1];
            $row = Database::one(
                'SELECT c.name AS category_name
                 FROM posts p LEFT JOIN categories c ON c.id = p.category_id
                 WHERE p.wp_id = ?',
                array($postId)
            );
            if (!$row) {
                return array(null, '');
            }
            return array($postId, $row['category_name'] !== null ? (string) $row['category_name'] : '');
        }

        if (preg_match('#^/topic/([^/?]+)#', $path, $m)) {
            $raw = $m[1];
            $decoded = rawurldecode($raw);
            $row = Database::one(
                'SELECT name FROM categories WHERE name = ? OR slug = ? OR slug = ? LIMIT 1',
                array($decoded, $raw, $decoded)
            );
            $name = $row ? (string) $row['name'] : $decoded;
            if (function_exists('mb_substr')) {
                $name = mb_substr($name, 0, 128, 'UTF-8');
            } else {
                $name = substr($name, 0, 128);
            }
            return array(null, $name);
        }

        return array(null, '');
    }

    private static function clientIp(Request $request)
    {
        $forwarded = $request->getHeaderLine('X-Forwarded-For');
        if ($forwarded !== '') {
            $first = trim(explode(',', $forwarded)[0]);
            if ($first !== '') {
                return $first;
            }
        }
        $real = $request->getHeaderLine('X-Real-IP');
        if ($real !== '') {
            return trim($real);
        }
        return $request->getServerParams()['REMOTE_ADDR'] ?? '';
    }

    private static function cleanGeo($value, $max)
    {
        $value = trim((string) $value);
        if ($value === '') {
            return '';
        }
        $decoded = rawurldecode($value);
        if ($decoded !== '') {
            $value = $decoded;
        }
        if (function_exists('mb_substr')) {
            return mb_substr($value, 0, $max, 'UTF-8');
        }
        return substr($value, 0, $max);
    }
}
