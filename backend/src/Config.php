<?php

namespace App;

/**
 * Tiny .env loader (no framework dependency).
 * Environment variables take precedence over .env values.
 */
class Config
{
    private static $loaded = false;
    private static $values = array();

    public static function load($path)
    {
        if (self::$loaded) {
            return;
        }
        self::$loaded = true;
        if (!is_readable($path)) {
            return;
        }
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }
        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || $line[0] === '#') {
                continue;
            }
            $pos = strpos($line, '=');
            if ($pos === false) {
                continue;
            }
            $key = trim(substr($line, 0, $pos));
            $value = trim(substr($line, $pos + 1));
            self::$values[$key] = $value;
        }
    }

    public static function get($key, $default = null)
    {
        $env = getenv($key);
        if ($env !== false && $env !== '') {
            return $env;
        }
        return array_key_exists($key, self::$values) ? self::$values[$key] : $default;
    }

    /**
     * Browser origin allowed to call the API (CORS).
     * CORS_ORIGIN may hold one origin or a comma-separated allowlist (e.g. the
     * admin subdomain and the public site for SSE). The response must carry a
     * single value, so pass the request's Origin header: when it matches an
     * allowlisted entry, that origin is echoed; otherwise the first entry is
     * returned (and the browser blocks it).
     * When CORS_ORIGIN is unset or "*", fall back to the admin panel's own
     * origin (from ADMIN_URL) instead of allowing every website. Server-side
     * callers (the Next.js site) are not affected by CORS.
     */
    public static function corsOrigin($requestOrigin = '')
    {
        $configured = trim((string) self::get('CORS_ORIGIN', ''));
        $allowed = array();
        if ($configured !== '' && $configured !== '*') {
            foreach (preg_split('/[,\s]+/', $configured) ?: array() as $entry) {
                $entry = rtrim(trim($entry), '/');
                if ($entry !== '') {
                    $allowed[] = $entry;
                }
            }
        }
        if (!$allowed) {
            $adminUrl = (string) self::get('ADMIN_URL', '');
            $parts = parse_url($adminUrl);
            if (!empty($parts['scheme']) && !empty($parts['host'])) {
                $origin = $parts['scheme'] . '://' . $parts['host'];
                if (!empty($parts['port'])) {
                    $origin .= ':' . $parts['port'];
                }
                $allowed[] = $origin;
            }
        }
        if (!$allowed) {
            return $configured !== '' ? $configured : '*';
        }
        $requestOrigin = rtrim(trim((string) $requestOrigin), '/');
        if ($requestOrigin !== '' && in_array($requestOrigin, $allowed, true)) {
            return $requestOrigin;
        }
        return $allowed[0];
    }
}
