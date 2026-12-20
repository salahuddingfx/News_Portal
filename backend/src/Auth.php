<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Bearer-token admin authentication for the React admin panel.
 *
 * Login returns a random token once; only its sha256 hash is stored, so a DB
 * leak cannot leak usable tokens. Tokens expire after 7 days. Stateless on
 * every request, so no cookies/CSRF — safe cross-origin (Vercel ↔ API host).
 */
class Auth
{
    const TTL = 604800; // 7 days

    /** @return string|null raw token, or null on bad credentials */
    public static function login($username, $password)
    {
        $user = Database::one('SELECT * FROM users WHERE username = ?', array(trim((string) $username)));
        if (!$user || !password_verify((string) $password, $user['password_hash'])) {
            return null;
        }
        $raw = bin2hex(random_bytes(32));
        Database::query(
            'INSERT INTO auth_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
            array((int) $user['id'], hash('sha256', $raw), date('Y-m-d H:i:s', time() + self::TTL))
        );
        self::purge();
        return $raw;
    }

    /** Raw token from the Authorization header of a request, or ''. */
    public static function tokenFromRequest(Request $request)
    {
        $header = $request->getHeaderLine('Authorization');
        if ($header !== '' && stripos($header, 'Bearer ') === 0) {
            return trim(substr($header, 7));
        }
        // Fallback for contexts that cannot set headers.
        $body = $request->getParsedBody();
        if (is_array($body) && !empty($body['token'])) {
            return (string) $body['token'];
        }
        return '';
    }

    /** @return array|null {id, username, displayName} for a valid token */
    public static function userFromToken($raw)
    {
        if (!is_string($raw) || $raw === '') {
            return null;
        }
        $row = Database::one(
            'SELECT u.id, u.username, u.display_name
             FROM auth_tokens t JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = ? AND t.expires_at > NOW()',
            array(hash('sha256', $raw))
        );
        if (!$row) {
            return null;
        }
        return array(
            'id' => (int) $row['id'],
            'username' => (string) $row['username'],
            'displayName' => (string) $row['display_name'],
        );
    }

    /** Convenience: user behind a request (null when unauthenticated). */
    public static function user(Request $request)
    {
        return self::userFromToken(self::tokenFromRequest($request));
    }

    public static function logout($raw)
    {
        if (!is_string($raw) || $raw === '') {
            return;
        }
        Database::query('DELETE FROM auth_tokens WHERE token_hash = ?', array(hash('sha256', $raw)));
    }

    private static function purge()
    {
        Database::query('DELETE FROM auth_tokens WHERE expires_at < NOW()');
    }
}
