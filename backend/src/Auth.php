<?php

namespace App;

/** Session-based admin authentication + CSRF tokens. */
class Auth
{
    public static function start()
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        session_name(Config::get('SESSION_NAME', 'focus_cms_session'));
        session_set_cookie_params(array(
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ));
        session_start();
    }

    public static function check()
    {
        self::start();
        return !empty($_SESSION['user_id']);
    }

    public static function user()
    {
        self::start();
        if (empty($_SESSION['user_id'])) {
            return null;
        }
        return Database::one(
            'SELECT id, username, display_name FROM users WHERE id = ?',
            array($_SESSION['user_id'])
        );
    }

    public static function login($username, $password)
    {
        $user = Database::one('SELECT * FROM users WHERE username = ?', array(trim($username)));
        if (!$user || !password_verify($password, $user['password_hash'])) {
            return false;
        }
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $user['id'];
        return true;
    }

    public static function logout()
    {
        self::start();
        $_SESSION = array();
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
    }

    public static function csrfToken()
    {
        self::start();
        if (empty($_SESSION['csrf'])) {
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf'];
    }

    public static function csrfValid($token)
    {
        self::start();
        return !empty($_SESSION['csrf']) && is_string($token) && hash_equals($_SESSION['csrf'], $token);
    }
}
