<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Server-Sent Events hub.
 *
 * Every content mutation (posts, categories, settings, users, roles, profile,
 * throttled page views) appends a row to the `events` outbox table. Clients
 * subscribe over plain SSE:
 *
 *   GET /api/events        — public stream (post/category/settings events)
 *   GET /api/admin/events  — authenticated admin stream (filtered by the
 *                            signed-in user's permissions), Bearer token
 *
 * SSE requests are bounded (SSE_MAX_SECONDS, default 20s) and end with a
 * `close` event so workers are never held indefinitely; EventSource and the
 * admin client reconnect using the last event id (`since` query or the
 * standard `Last-Event-ID` header).
 *
 * Optional: set SITE_REVALIDATE_URL (+ SITE_REVALIDATE_SECRET) to POST an
 * on-demand ISR revalidation hook after each relevant event.
 */
class Events
{
    /** Event type prefixes streamed on the unauthenticated public endpoint. */
    const PUBLIC_PREFIXES = array('post.', 'category.', 'settings.');

    /** Only these event types trigger the Next.js revalidation webhook. */
    const REVALIDATE_PREFIXES = array('post.', 'category.', 'settings.');

    /** Keep the outbox small. */
    const KEEP_DAYS = 7;
    const MAX_ROWS = 1000;

    /**
     * Append an event. Never throws — a missing/unreachable events table must
     * not break content saves.
     *
     * @param string $type   e.g. `post.created`
     * @param string $entity e.g. `post`
     * @param string $entityId
     * @param array $payload public-safe JSON data
     */
    public static function emit($type, $entity = '', $entityId = '', array $payload = array())
    {
        try {
            Database::query(
                'INSERT INTO events (type, entity, entity_id, payload, created_at) VALUES (?, ?, ?, ?, NOW())',
                array(
                    (string) $type,
                    (string) $entity,
                    (string) $entityId,
                    json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                )
            );
            self::maybePrune();
        } catch (\Throwable $e) {
            return;
        }
        self::queueRevalidate((string) $type);
    }

    /** Emit unless the same type was emitted less than `$seconds` ago. */
    public static function emitThrottled(
        $type,
        $entity = '',
        $entityId = '',
        array $payload = array(),
        $seconds = 5
    ) {
        try {
            $recent = Database::value(
                'SELECT id FROM events WHERE type = ? AND created_at >= (NOW() - INTERVAL ? SECOND) ORDER BY id DESC LIMIT 1',
                array((string) $type, (int) $seconds)
            );
            if ($recent) {
                return;
            }
        } catch (\Throwable $e) {
            // fall through — emit() is guarded too
        }
        self::emit($type, $entity, $entityId, $payload);
    }

    public static function latestId()
    {
        try {
            return (int) Database::value('SELECT COALESCE(MAX(id), 0) FROM events');
        } catch (\Throwable $e) {
            return 0;
        }
    }

    /**
     * Events after `$lastId`, oldest first.
     *
     * @param string[]|null $prefixes Only include types starting with one of these
     * @return array<int, array>
     */
    public static function since($lastId, $limit = 100, $prefixes = null)
    {
        try {
            $rows = Database::all(
                'SELECT id, type, entity, entity_id, payload, created_at FROM events WHERE id > ? ORDER BY id ASC LIMIT ' . (int) $limit,
                array((int) $lastId)
            );
        } catch (\Throwable $e) {
            return array();
        }
        if (!is_array($prefixes) || !$prefixes) {
            return $rows;
        }
        $out = array();
        foreach ($rows as $row) {
            if (self::matchesPrefixes((string) $row['type'], $prefixes)) {
                $out[] = $row;
            }
        }
        return $out;
    }

    /** Prefixes visible to a given admin payload (from Auth::userFromToken). */
    public static function prefixesForUser($user)
    {
        $out = array();
        if (Rbac::can($user, 'posts.view')) {
            $out[] = 'post.';
        }
        if (Rbac::canAny($user, array('posts.view', 'categories.manage'))) {
            $out[] = 'category.';
        }
        if (Rbac::can($user, 'settings.manage')) {
            $out[] = 'settings.';
        }
        if (Rbac::can($user, 'users.manage')) {
            $out[] = 'user.';
        }
        if (Rbac::can($user, 'roles.manage')) {
            $out[] = 'role.';
        }
        if (Rbac::can($user, 'dashboard.view')) {
            $out[] = 'visit.';
        }
        if (Rbac::can($user, 'contact.manage')) {
            $out[] = 'contact.';
        }
        return $out;
    }

    /**
     * Stream SSE events for the request then exit. Handles its own headers
     * (content negotiation bypasses Slim's buffered response on purpose).
     */
    public static function stream(Request $request, $isAdmin)
    {
        $params = $request->getQueryParams();
        $lastId = isset($params['since']) ? (int) $params['since'] : 0;
        if ($lastId <= 0) {
            $header = trim($request->getHeaderLine('Last-Event-ID'));
            if ($header !== '' && ctype_digit($header)) {
                $lastId = (int) $header;
            }
        }

        if ($isAdmin) {
            $user = $request->getAttribute('adminUser');
            $prefixes = self::prefixesForUser($user);
        } else {
            $prefixes = self::PUBLIC_PREFIXES;
        }

        // No cursor (fresh connection, first page load) → only stream events
        // that happen from now on; never replay the whole backlog.
        if ($lastId <= 0) {
            $lastId = self::latestId();
        }

        // Default cursor is "now"; clients pass `since` on reconnect to catch up.
        $maxSeconds = (int) Config::get('SSE_MAX_SECONDS', 20);
        if ($maxSeconds < 3) {
            $maxSeconds = 3;
        }
        if ($maxSeconds > 120) {
            $maxSeconds = 120;
        }

        @ini_set('zlib.output_compression', '0');
        @ini_set('output_buffering', '0');
        @ini_set('implicit_flush', '1');
        while (ob_get_level() > 0) {
            @ob_end_flush();
        }
        @set_time_limit(0);
        ignore_user_abort(true);

        $origin = Config::corsOrigin(isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '');
        if (!headers_sent()) {
            header('Content-Type: text/event-stream; charset=utf-8');
            header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
            header('Pragma: no-cache');
            header('X-Accel-Buffering: no');
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Access-Control-Allow-Headers: Authorization, Last-Event-ID, Cache-Control');
            header('Access-Control-Allow-Methods: GET, OPTIONS');
            header('Vary: Origin');
        }

        // Tell EventSource to retry after the bounded stream closes.
        echo "retry: 3000\n\n";
        echo ": connected lastId={$lastId}\n\n";
        @flush();

        $started = microtime(true);
        $lastPing = 0.0;

        while (!connection_aborted() && (microtime(true) - $started) < $maxSeconds) {
            $rows = self::since($lastId, 100, $prefixes);
            foreach ($rows as $row) {
                $id = (int) $row['id'];
                if ($id <= $lastId) {
                    continue;
                }
                $lastId = $id;
                $payload = json_decode((string) $row['payload'], true);
                $data = array(
                    'id' => $id,
                    'type' => (string) $row['type'],
                    'entity' => (string) $row['entity'],
                    'entityId' => (string) $row['entity_id'],
                    'payload' => is_array($payload) ? $payload : array(),
                    'at' => (string) $row['created_at'],
                );
                echo 'id: ' . $id . "\n";
                echo 'event: ' . $row['type'] . "\n";
                echo 'data: ' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n\n";
                @flush();
                if (connection_aborted()) {
                    break;
                }
            }

            $elapsed = microtime(true);
            if ($elapsed - $lastPing >= 2) {
                $lastPing = $elapsed;
                echo ": ping " . gmdate('H:i:s') . "\n\n";
                @flush();
                if (connection_aborted()) {
                    break;
                }
            }

            usleep(500000);
        }

        echo "event: close\ndata: {\"reason\":\"stream-end\"}\n\n";
        @flush();
        exit;
    }

    /* ------------------------------ internals ------------------------------ */

    private static function matchesPrefixes($type, array $prefixes)
    {
        foreach ($prefixes as $prefix) {
            if ($prefix !== '' && strpos($type, $prefix) === 0) {
                return true;
            }
        }
        return false;
    }

    private static function maybePrune()
    {
        if (random_int(1, 25) !== 1) {
            return;
        }
        try {
            Database::query(
                'DELETE FROM events WHERE created_at < (NOW() - INTERVAL ' . (int) self::KEEP_DAYS . ' DAY)'
            );
            Database::query(
                'DELETE FROM events WHERE id <= (SELECT id FROM (SELECT id FROM events ORDER BY id DESC LIMIT 1 OFFSET ' . (int) self::MAX_ROWS . ') t)'
            );
        } catch (\Throwable $e) {
            // best-effort only
        }
    }

    /** Schedule the optional ISR revalidation webhook after the response. */
    private static function queueRevalidate($type)
    {
        $url = trim((string) Config::get('SITE_REVALIDATE_URL', ''));
        if ($url === '' || !self::matchesPrefixes($type, self::REVALIDATE_PREFIXES)) {
            return;
        }
        static $queued = false;
        if ($queued) {
            return;
        }
        $queued = true;
        $secret = (string) Config::get('SITE_REVALIDATE_SECRET', '');
        register_shutdown_function(function () use ($url, $secret, $type) {
            if (function_exists('fastcgi_finish_request')) {
                @fastcgi_finish_request();
            }
            $body = json_encode(array('type' => $type), JSON_UNESCAPED_UNICODE);
            try {
                if (function_exists('curl_init')) {
                    $ch = curl_init($url);
                    curl_setopt_array($ch, array(
                        CURLOPT_POST => true,
                        CURLOPT_POSTFIELDS => $body,
                        CURLOPT_HTTPHEADER => array(
                            'Content-Type: application/json',
                            'X-Revalidate-Secret: ' . $secret,
                        ),
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_TIMEOUT => 2,
                        CURLOPT_CONNECTTIMEOUT => 1,
                    ));
                    @curl_exec($ch);
                    @curl_close($ch);
                    return;
                }
                $context = stream_context_create(array(
                    'http' => array(
                        'method' => 'POST',
                        'header' => "Content-Type: application/json\r\nX-Revalidate-Secret: " . $secret . "\r\n",
                        'content' => $body,
                        'timeout' => 2,
                    ),
                ));
                @file_get_contents($url, false, $context);
            } catch (\Throwable $e) {
                // the site still refreshes on its ISR timer
            }
        });
    }
}
