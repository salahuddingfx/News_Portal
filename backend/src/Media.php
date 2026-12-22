<?php

namespace App;

/**
 * Media URL helpers.
 *
 * Uploaded files are stored as root-relative paths (`/uploads/YYYY/MM/file.jpg`)
 * so the database never contains a hardcoded host. Each client resolves them
 * against its configured backend base URL (the Next.js site via CMS_API_URL,
 * the admin panel via VITE_API_URL), so local/staging/production all work.
 */
class Media
{
    /** Maximum image upload size (MB) accepted by the API and admin UI. */
    public const MAX_UPLOAD_MB = 20;

    /** Normalize a value (string / array / JSON settings) to relative upload paths. */
    public static function normalize($value)
    {
        if (is_array($value)) {
            $out = array();
            foreach ($value as $key => $item) {
                $out[$key] = self::normalize($item);
            }
            return $out;
        }
        if (!is_string($value)) {
            return $value;
        }
        return self::normalizeString($value);
    }

    public static function normalizeString($value)
    {
        $hosts = array('api\\.focuscoxsbazar\\.com', 'localhost', '127\\.0\\.0\\.1');
        $base = rtrim((string) Config::get('APP_BASE_URL', ''), '/');
        if ($base !== '') {
            $host = parse_url($base, PHP_URL_HOST);
            if (is_string($host) && $host !== '') {
                $hosts[] = preg_quote($host, '#');
            }
        }
        $hosts = array_values(array_unique($hosts));
        $pattern = '#https?://(?:' . implode('|', $hosts) . ')(?::\\d+)?/uploads/#i';
        $normalized = preg_replace($pattern, '/uploads/', $value);
        return $normalized === null ? $value : $normalized;
    }

    /** Root-relative upload path returned by the upload endpoints. */
    public static function uploadPath($relative)
    {
        return '/uploads/' . ltrim((string) $relative, '/');
    }
}
