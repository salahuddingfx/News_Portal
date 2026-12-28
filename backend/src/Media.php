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

    /** WebP quality used when converting uploads. */
    public const WEBP_QUALITY = 82;

    /**
     * Convert a raster image file (JPG/PNG) to WebP next to the original and
     * remove the original. GIF, SVG and WebP files are always kept as they are
     * (GIF/SVG are used for animated ad creatives). Returns the (possibly new)
     * absolute file path. Returns the original path unchanged when GD is missing
     * or conversion fails.
     */
    public static function convertToWebp($path, $mime = null)
    {
        $path = (string) $path;
        if (!is_file($path)) {
            return $path;
        }
        $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        if (in_array($mime, array('image/svg+xml', 'image/webp', 'image/gif'), true) || in_array($ext, array('svg', 'webp', 'gif'), true)) {
            return $path;
        }
        if (!function_exists('imagecreatefromstring') || !function_exists('imagewebp')) {
            return $path;
        }
        $info = @getimagesize($path);
        if (!$info || empty($info['mime'])) {
            return $path;
        }
        $type = $info['mime'];
        if (!in_array($type, array('image/jpeg', 'image/png'), true)) {
            return $path;
        }

        $data = @file_get_contents($path);
        if ($data === false) {
            return $path;
        }
        $image = @imagecreatefromstring($data);
        if (!$image) {
            return $path;
        }

        $width = imagesx($image);
        $height = imagesy($image);
        $canvas = imagecreatetruecolor($width, $height);
        if (!$canvas) {
            imagedestroy($image);
            return $path;
        }
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
        imagefilledrectangle($canvas, 0, 0, $width, $height, $transparent);
        imagecopy($canvas, $image, 0, 0, 0, 0, $width, $height);
        imagedestroy($image);

        $target = preg_replace('#\.[^./]+$#', '', $path) . '.webp';
        $saved = @imagewebp($canvas, $target, self::WEBP_QUALITY);
        imagedestroy($canvas);
        if (!$saved || !is_file($target) || filesize($target) === 0) {
            if (is_file($target) && $target !== $path) {
                @unlink($target);
            }
            return $path;
        }
        if ($target !== $path) {
            @unlink($path);
        }
        return $target;
    }

}
