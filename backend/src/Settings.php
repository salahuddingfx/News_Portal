<?php

namespace App;

/**
 * Site settings (brand, navbar, team, contact, videos, ads …) stored as one
 * JSON document per key in the `settings` table. Values are decoded on read.
 */
class Settings
{
    /** Keys the admin panel is allowed to write. */
    const KEYS = array('brand', 'nav', 'footer', 'contact', 'videos', 'ads', 'team', 'about', 'career');

    /** @var array|null request-level cache */
    private static $cache = null;

    /** @return array<string, mixed> key => decoded value */
    public static function all()
    {
        if (self::$cache !== null) {
            return self::$cache;
        }
        $out = array();
        foreach (Database::all('SELECT skey, svalue FROM settings') as $row) {
            $decoded = json_decode($row['svalue'], true);
            $out[$row['skey']] = (json_last_error() === JSON_ERROR_NONE) ? $decoded : $row['svalue'];
        }
        return self::$cache = $out;
    }

    public static function get($key, $default = null)
    {
        $all = self::all();
        return array_key_exists($key, $all) ? $all[$key] : $default;
    }

    public static function set($key, $value)
    {
        $value = Media::normalize($value);
        Database::query(
            'INSERT INTO settings (skey, svalue) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE svalue = VALUES(svalue)',
            array(
                (string) $key,
                json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            )
        );
        self::$cache = null;
    }

    public static function flush()
    {
        self::$cache = null;
    }
}
