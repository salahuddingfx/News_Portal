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
     * When CORS_ORIGIN is unset or "*", fall back to the admin panel's own
     * origin (from ADMIN_URL) instead of allowing every website. Server-side
     * callers (the Next.js site) are not affected by CORS.
     */
    public static function corsOrigin()
    {
        $configured = trim((string) self::get('CORS_ORIGIN', ''));
        if ($configured !== '' && $configured !== '*') {
            return $configured;
        }
        $adminUrl = (string) self::get('ADMIN_URL', '');
        $parts = parse_url($adminUrl);
        if (!empty($parts['scheme']) && !empty($parts['host'])) {
            $origin = $parts['scheme'] . '://' . $parts['host'];
            if (!empty($parts['port'])) {
                $origin .= ':' . $parts['port'];
            }
            return $origin;
        }
        return $configured !== '' ? $configured : '*';
    }
}
