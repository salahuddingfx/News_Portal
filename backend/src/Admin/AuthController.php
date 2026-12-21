<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/** POST /api/admin/login · POST /api/admin/logout · GET /api/admin/me · POST /api/admin/profile */
class AuthController
{
    public function login(Request $request, Response $response): Response
    {
        $body = (array) $request->getParsedBody();
        $username = isset($body['username']) ? (string) $body['username'] : '';
        $password = isset($body['password']) ? (string) $body['password'] : '';

        $token = Auth::login($username, $password);
        if ($token === null) {
            return json_response($response, array('error' => 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।'), 401);
        }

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
            'SELECT id, username, display_name, password_hash FROM users WHERE id = ?',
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
                'UPDATE users SET username = ?, display_name = ?, password_hash = ? WHERE id = ?',
                array($username, $displayName, password_hash($newPassword, PASSWORD_DEFAULT), $userId)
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
                'UPDATE users SET username = ?, display_name = ? WHERE id = ?',
                array($username, $displayName, $userId)
            );
        }

        $fresh = Auth::userFromToken(Auth::tokenFromRequest($request));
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
