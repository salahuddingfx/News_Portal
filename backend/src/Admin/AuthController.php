<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use App\Events;
use App\Mailer;
use App\RateLimit;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/** POST /api/admin/login · logout · me · profile · forgot-password · reset-password */
class AuthController
{
    public function login(Request $request, Response $response): Response
    {
        $body = (array) $request->getParsedBody();
        $username = isset($body['username']) ? (string) $body['username'] : '';
        $password = isset($body['password']) ? (string) $body['password'] : '';
        $remember = !empty($body['remember']);

        // Brute-force guard: limit attempts per IP and per account name.
        $ip = RateLimit::ip($request);
        $idKey = 'login:id:' . strtolower(trim($username));
        if (!RateLimit::hit('login:ip:' . $ip, 15, 900) || !RateLimit::hit($idKey, 8, 900)) {
            return json_response(
                $response,
                array('error' => 'অনেকবার লগইন চেষ্টা হয়েছে — ১৫ মিনিট পরে আবার চেষ্টা করুন।'),
                429
            );
        }

        $token = Auth::login($username, $password, $remember);
        if ($token === null) {
            return json_response($response, array('error' => 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।'), 401);
        }
        RateLimit::clear($idKey);

        $user = Auth::userFromToken($token);
        return json_response($response, array('token' => $token, 'user' => $user));
    }

    public function logout(Request $request, Response $response): Response
    {
        Auth::logout(Auth::tokenFromRequest($request));
        return json_response($response, array('ok' => true));
    }

    public function me(Request $request, Response $response): Response
    {
        // The auth middleware already validated the token for this path.
        return json_response($response, array('user' => $request->getAttribute('adminUser')));
    }

    /**
     * POST /api/admin/forgot-password — public.
     * Request a reset link for a username or email. Always returns the same
     * generic message so the endpoint cannot be used to enumerate accounts.
     */
    public function forgotPassword(Request $request, Response $response): Response
    {
        $body = (array) $request->getParsedBody();
        $identifier = trim(isset($body['username'])
            ? (string) $body['username']
            : (isset($body['identifier']) ? (string) $body['identifier'] : ''));

        // Limit reset requests per IP so the form cannot be used for mail spam.
        if (!RateLimit::hit('forgot:ip:' . RateLimit::ip($request), 5, 900)) {
            return json_response(
                $response,
                array('error' => 'অনেকবার অনুরোধ করা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।'),
                429
            );
        }

        $generic = 'যদি এই তথ্যের সাথে মিলে যাওয়া কোনো সক্রিয় অ্যাকাউন্ট থাকে এবং তাতে ইমেইল সংরক্ষিত থাকে, পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।';
        if ($identifier === '') {
            return json_response($response, array('ok' => true, 'message' => $generic));
        }

        $user = Database::one(
            'SELECT id, username, display_name, email FROM users
             WHERE is_active = 1 AND (username = ? OR (email IS NOT NULL AND email = ?)) LIMIT 1',
            array($identifier, strtolower($identifier))
        );
        if (!$user || trim((string) $user['email']) === '') {
            return json_response($response, array('ok' => true, 'message' => $generic));
        }

        // Throttle repeated requests for the same account (still generic).
        $recent = Database::one(
            'SELECT id FROM password_resets WHERE user_id = ? AND created_at > (NOW() - INTERVAL 30 SECOND) LIMIT 1',
            array((int) $user['id'])
        );
        if ($recent) {
            return json_response($response, array('ok' => true, 'message' => $generic));
        }

        $raw = bin2hex(random_bytes(32));
        Database::query('DELETE FROM password_resets WHERE user_id = ? OR expires_at < NOW()', array((int) $user['id']));
        Database::query(
            'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1800 SECOND))',
            array((int) $user['id'], hash('sha256', $raw))
        );

        $adminUrl = rtrim((string) \App\Config::get('ADMIN_URL', 'https://admin.focuscoxsbazar.com/'), '/');
        $link = $adminUrl . '/reset-password?token=' . $raw;
        $sent = Mailer::sendPasswordReset((string) $user['email'], (string) $user['display_name'], $link, 30);
        if (!$sent) {
            error_log('Password reset mail failed for user ' . $user['username']);
        }

        return json_response($response, array('ok' => true, 'message' => $generic));
    }

    /**
     * POST /api/admin/reset-password — public.
     * Consumes a one-time reset token, updates the password, revokes every
     * session token and invalidates outstanding reset tokens.
     */
    public function resetPassword(Request $request, Response $response): Response
    {
        $body = (array) $request->getParsedBody();
        $token = trim(isset($body['token']) ? (string) $body['token'] : '');
        $password = isset($body['password']) ? (string) $body['password'] : '';

        if (!preg_match('/^[a-f0-9]{64}$/', $token)) {
            return json_response($response, array('error' => 'রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ।'), 422);
        }
        if (strlen($password) < 6) {
            return json_response($response, array('error' => 'নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।'), 422);
        }

        $row = Database::one(
            'SELECT r.id AS reset_id, r.user_id, u.is_active
             FROM password_resets r
             JOIN users u ON u.id = r.user_id
             WHERE r.token_hash = ? AND r.expires_at > NOW() LIMIT 1',
            array(hash('sha256', $token))
        );
        if (!$row || !(int) $row['is_active']) {
            return json_response($response, array('error' => 'রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ। আবার অনুরোধ করুন।'), 422);
        }

        $userId = (int) $row['user_id'];
        Database::query(
            'UPDATE users SET password_hash = ? WHERE id = ?',
            array(password_hash($password, PASSWORD_DEFAULT), $userId)
        );
        Database::query('DELETE FROM password_resets WHERE user_id = ?', array($userId));
        Auth::revokeUserTokens($userId);

        return json_response($response, array('ok' => true));
    }

    /**
     * Update the signed-in user's own profile (display name, username and
     * optionally password). No RBAC permission is needed — only a valid token.
     * Changing the password requires the current password and revokes every
     * other session token while keeping the current one.
     */
    public function updateProfile(Request $request, Response $response): Response
    {
        $viewer = $request->getAttribute('adminUser');
        $userId = (int) $viewer['id'];
        $row = Database::one(
            'SELECT id, username, display_name, email, avatar, password_hash FROM users WHERE id = ?',
            array($userId)
        );
        if (!$row) {
            return json_response($response, array('error' => 'ব্যবহারকারী পাওয়া যায়নি।'), 404);
        }

        $body = (array) $request->getParsedBody();
        $username = array_key_exists('username', $body)
            ? trim((string) $body['username'])
            : (string) $row['username'];
        if (!$this->validUsername($username)) {
            return json_response(
                $response,
                array('error' => 'ইউজারনেম ৩–৬৪ অক্ষরের হতে হবে (শুধু অক্ষর, সংখ্যা, . _ @ -)।'),
                422
            );
        }
        $clash = Database::one(
            'SELECT id FROM users WHERE username = ? AND id <> ?',
            array($username, $userId)
        );
        if ($clash) {
            return json_response($response, array('error' => 'এই ইউজারনেম ইতিমধ্যে ব্যবহৃত।'), 409);
        }

        $displayName = array_key_exists('display_name', $body)
            ? trim((string) $body['display_name'])
            : (string) $row['display_name'];
        if ($displayName === '') {
            $displayName = $username;
        }

        if (array_key_exists('email', $body)) {
            $email = strtolower(trim((string) $body['email']));
        } else {
            $email = $row['email'] !== null ? (string) $row['email'] : '';
        }
        if ($email !== '') {
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email, 'UTF-8') > 190) {
                return json_response($response, array('error' => 'সঠিক ইমেইল ঠিকানা দিন।'), 422);
            }
            $emailClash = Database::one(
                'SELECT id FROM users WHERE email IS NOT NULL AND email = ? AND id <> ?',
                array($email, $userId)
            );
            if ($emailClash) {
                return json_response($response, array('error' => 'এই ইমেইল ইতিমধ্যে অন্য অ্যাকাউন্টে ব্যবহৃত।'), 409);
            }
        }
        $emailValue = $email !== '' ? $email : null;

        if (array_key_exists('avatar', $body)) {
            $avatar = trim((string) $body['avatar']);
            if ($avatar !== '') {
                $avatar = \App\Media::normalize($avatar);
                if (mb_strlen($avatar, 'UTF-8') > 600
                    || ($avatar[0] !== '/' && !preg_match('#^https?://#i', $avatar))) {
                    return json_response($response, array('error' => 'প্রোফাইল ছবির ঠিকানা সঠিক নয়।'), 422);
                }
            }
        } else {
            $avatar = isset($row['avatar']) ? (string) $row['avatar'] : '';
        }

        $newPassword = isset($body['new_password']) ? (string) $body['new_password'] : '';
        $currentPassword = isset($body['current_password']) ? (string) $body['current_password'] : '';
        $passwordChanged = false;
        if ($newPassword !== '') {
            if (!password_verify($currentPassword, (string) $row['password_hash'])) {
                return json_response($response, array('error' => 'বর্তমান পাসওয়ার্ড সঠিক নয়।'), 422);
            }
            if (strlen($newPassword) < 6) {
                return json_response($response, array('error' => 'নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।'), 422);
            }
            $passwordChanged = true;
        }

        if ($passwordChanged) {
            Database::query(
                'UPDATE users SET username = ?, display_name = ?, email = ?, avatar = ?, password_hash = ? WHERE id = ?',
                array($username, $displayName, $emailValue, $avatar, password_hash($newPassword, PASSWORD_DEFAULT), $userId)
            );
            $currentRaw = Auth::tokenFromRequest($request);
            if ($currentRaw !== '') {
                Database::query(
                    'DELETE FROM auth_tokens WHERE user_id = ? AND token_hash <> ?',
                    array($userId, hash('sha256', $currentRaw))
                );
            }
        } else {
            Database::query(
                'UPDATE users SET username = ?, display_name = ?, email = ?, avatar = ? WHERE id = ?',
                array($username, $displayName, $emailValue, $avatar, $userId)
            );
        }

        $fresh = Auth::userFromToken(Auth::tokenFromRequest($request));
        Events::emit('user.updated', 'user', (string) $userId, array(
            'id' => $userId,
            'username' => isset($fresh['username']) ? (string) $fresh['username'] : $username,
            'displayName' => isset($fresh['displayName']) ? (string) $fresh['displayName'] : $displayName,
            'self' => true,
        ));
        return json_response($response, array('user' => $fresh, 'passwordChanged' => $passwordChanged));
    }

    private function validUsername($username)
    {
        $len = mb_strlen($username, 'UTF-8');
        if ($len < 3 || $len > 64) {
            return false;
        }
        return (bool) preg_match('/^[\p{L}\p{M}\p{N}._@-]+$/u', $username);
    }
}
