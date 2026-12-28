<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Simple database-backed rate limiter (fixed window).
 *
 * No external service is needed, so it works on shared hosting. Counters live
 * in the `rate_limits` table (see bin/migrate-rate-limit.php). If the table is
 * missing the limiter fails open (the request continues) so the site never
 * breaks after a code-only deploy.
 */
class RateLimit
{
    /**
     * Count one hit for a bucket and tell whether it is still allowed.
     *
     * @param string $bucket  unique key, e.g. "login:ip:1.2.3.4"
     * @param int    $max     allowed hits inside the window
     * @param int    $seconds window length in seconds
     * @return bool true = allowed, false = limit reached
     */
    public static function hit($bucket, $max, $seconds)
    {
        try {
            $key = hash('sha256', (string) $bucket);
            $max = max(1, (int) $max);
            $seconds = max(1, (int) $seconds);

            Database::query(
                'INSERT INTO rate_limits (rate_key, hits, window_start, expires_at)
                 VALUES (?, 1, NOW(), DATE_ADD(NOW(), INTERVAL ' . $seconds . ' SECOND))
                 ON DUPLICATE KEY UPDATE
                   hits = IF(expires_at <= NOW(), 1, hits + 1),
                   window_start = IF(expires_at <= NOW(), NOW(), window_start),
                   expires_at = IF(expires_at <= NOW(), DATE_ADD(NOW(), INTERVAL ' . $seconds . ' SECOND), expires_at)',
                array($key)
            );

            // Occasional cleanup of old counters (roughly 2% of calls).
            if (random_int(1, 50) === 1) {
                Database::query('DELETE FROM rate_limits WHERE expires_at < NOW()');
            }

            $hits = (int) Database::value(
                'SELECT hits FROM rate_limits WHERE rate_key = ?',
                array($key)
            );
            return $hits <= $max;
        } catch (\Throwable $e) {
            return true;
        }
    }

    /** Remove a bucket (e.g. after a successful login). */
    public static function clear($bucket)
    {
        try {
            Database::query('DELETE FROM rate_limits WHERE rate_key = ?', array(hash('sha256', (string) $bucket)));
        } catch (\Throwable $e) {
            // ignore
        }
    }

    /**
     * Best-effort client IP (first X-Forwarded-For hop, X-Real-IP, or socket).
     * Only used as a rate-limit key — never stored as a raw IP.
     */
    public static function ip(Request $request, $fallback = '')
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
        $fallback = trim((string) $fallback);
        if ($fallback !== '') {
            return $fallback;
        }
        return (string) ($request->getServerParams()['REMOTE_ADDR'] ?? '');
    }
}
