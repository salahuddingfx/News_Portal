<?php

namespace App;

/**
 * Authenticated application-layer encryption at rest (AES-256-GCM) for
 * sensitive text fields stored in MySQL.
 *
 * Uses `APP_ENC_KEY` (32-byte key, base64-encoded or `base64:...`).
 * Encrypted values are prefixed with `enc:v1:`; legacy plaintext rows are
 * returned unchanged on decrypt.
 */
class Crypto
{
    private const PREFIX = 'enc:v1:';
    private const CIPHER = 'aes-256-gcm';

    public static function encrypt($plaintext)
    {
        $text = (string) $plaintext;
        if ($text === '') {
            return '';
        }
        $key = self::key();
        if ($key === null || !function_exists('openssl_encrypt')) {
            return $text;
        }
        $iv = random_bytes(12);
        $tag = '';
        $cipher = @openssl_encrypt($text, self::CIPHER, $key, OPENSSL_RAW_DATA, $iv, $tag, '', 16);
        if ($cipher === false || strlen($tag) !== 16) {
            return $text;
        }
        return self::PREFIX . base64_encode($iv . $tag . $cipher);
    }

    public static function decrypt($value)
    {
        $raw = (string) $value;
        if ($raw === '' || strpos($raw, self::PREFIX) !== 0) {
            return $raw;
        }
        $key = self::key();
        if ($key === null || !function_exists('openssl_decrypt')) {
            return $raw;
        }
        $blob = base64_decode(substr($raw, strlen(self::PREFIX)), true);
        if ($blob === false || strlen($blob) < 28) {
            return $raw;
        }
        $iv = substr($blob, 0, 12);
        $tag = substr($blob, 12, 16);
        $cipher = substr($blob, 28);
        $plain = @openssl_decrypt($cipher, self::CIPHER, $key, OPENSSL_RAW_DATA, $iv, $tag);
        return $plain === false ? $raw : $plain;
    }

    private static function key()
    {
        $raw = trim((string) Config::get('APP_ENC_KEY', ''));
        if ($raw === '') {
            return null;
        }
        if (stripos($raw, 'base64:') === 0) {
            $raw = substr($raw, 7);
        }
        $decoded = base64_decode($raw, true);
        if ($decoded !== false && strlen($decoded) === 32) {
            return $decoded;
        }
        return hash('sha256', $raw, true);
    }
}
