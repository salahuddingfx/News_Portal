<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Bearer-token admin authentication for the React admin panel.
 *
 * Login returns a random token once; only its sha256 hash is stored, so a DB
 * leak cannot leak usable tokens. Unremembered sessions expire after 12 hours;
 * "remember me" sessions last 30 days. Stateless on every request — the admin
 * SPA stores the token in a client-side cookie and sends it as Bearer, so no
 * automatic cookie auth/CSRF is needed (safe cross-origin Vercel ↔ API host).
 */
class Auth
{
    const SESSION_TTL = 43200;      // 12 hours
    const REMEMBER_TTL = 2592000;   // 30 days

    /** @return string|null raw token, or null on bad credentials / inactive user */
    public static function login($username, $password, $remember = false)
    {
        $identifier = trim((string) $username);
        $user = Database::one(
            'SELECT id, username, password_hash, is_active FROM users
             WHERE username = ? OR (email IS NOT NULL AND email = ?) LIMIT 1',
            array($identifier, strtolower($identifier))
        );
        if (!$user || !(int) $user['is_active'] || !password_verify((string) $password, $user['password_hash'])) {
            return null;
        }
        $ttl = $remember ? self::REMEMBER_TTL : self::SESSION_TTL;
        $raw = bin2hex(random_bytes(32));
        Database::query(
            'INSERT INTO auth_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))',
            array((int) $user['id'], hash('sha256', $raw), $ttl)
        );
        Database::query(
            'UPDATE users SET last_login_at = NOW() WHERE id = ?',
            array((int) $user['id'])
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

    /**
     * Resolve a raw token to the admin user incl. role + effective permissions.
     *
     * @return array|null {id, username, displayName, email, avatar, roleId, roleName, roleSlug, permissions[], lastLoginAt, createdAt}
     */
    public static function userFromToken($raw)
    {
        if (!is_string($raw) || $raw === '') {
            return null;
        }
        $row = Database::one(
            'SELECT u.id, u.username, u.display_name, u.email, u.avatar, u.role_id, u.is_active,
                    u.last_login_at, u.created_at,
                    r.name AS role_name, r.slug AS role_slug, r.permissions AS role_permissions
             FROM auth_tokens t
             JOIN users u ON u.id = t.user_id
             LEFT JOIN roles r ON r.id = u.role_id
             WHERE t.token_hash = ? AND t.expires_at > NOW()',
            array(hash('sha256', $raw))
        );
        if (!$row || !(int) $row['is_active']) {
            return null;
        }

        $roleSlug = $row['role_slug'] !== null ? (string) $row['role_slug'] : '';
        $permissions = $roleSlug === 'admin'
            ? Rbac::allPermissions()
            : Rbac::cleanPermissions(isset($row['role_permissions']) ? $row['role_permissions'] : '[]');

        return array(
            'id' => (int) $row['id'],
            'username' => (string) $row['username'],
            'displayName' => (string) $row['display_name'],
            'email' => $row['email'] !== null ? (string) $row['email'] : '',
            'avatar' => isset($row['avatar']) && $row['avatar'] !== null ? (string) $row['avatar'] : '',
            'roleId' => $row['role_id'] !== null ? (int) $row['role_id'] : null,
            'roleName' => $row['role_name'] !== null ? (string) $row['role_name'] : '',
            'roleSlug' => $roleSlug,
            'permissions' => $permissions,
            'lastLoginAt' => $row['last_login_at'],
            'createdAt' => $row['created_at'],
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

    /** Revoke every session token of a user (deactivation, password reset, delete). */
    public static function revokeUserTokens($userId)
    {
        Database::query('DELETE FROM auth_tokens WHERE user_id = ?', array((int) $userId));
    }

    private static function purge()
    {
        Database::query('DELETE FROM auth_tokens WHERE expires_at < NOW()');
    }
}
