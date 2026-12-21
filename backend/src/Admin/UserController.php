<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use App\Events;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Admin user manager.
 *
 * GET  /api/admin/users               — list users with role + activity
 * POST /api/admin/users               — create {username, password, display_name, role_id, is_active}
 * POST /api/admin/users/{id}          — update (password optional = unchanged)
 * POST /api/admin/users/{id}/delete   — delete (never self / last active admin)
 *
 * Every endpoint requires the `users.manage` permission. Passwords are stored
 * with password_hash(); deactivating or password-changing revokes the user's
 * bearer tokens so access stops immediately.
 */
class UserController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'users.manage')) !== null) {
            return $deny;
        }
        $viewer = $request->getAttribute('adminUser');

        $rows = Database::all(
            'SELECT u.id, u.username, u.display_name, u.email, u.avatar, u.role_id, u.is_active,
                    u.last_login_at, u.created_at,
                    r.name AS role_name, r.slug AS role_slug
             FROM users u LEFT JOIN roles r ON r.id = u.role_id
             ORDER BY u.id ASC'
        );

        $items = array();
        foreach ($rows as $row) {
            $items[] = $this->serialize($row, (int) $viewer['id']);
        }
        return json_response($response, array('items' => $items));
    }

    public function store(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'users.manage')) !== null) {
            return $deny;
        }
        $body = (array) $request->getParsedBody();

        $username = trim(isset($body['username']) ? (string) $body['username'] : '');
        if (!self::validUsername($username)) {
            return json_response(
                $response,
                array('error' => 'ইউজারনেম ৩–৬৪ অক্ষরের হতে হবে (শুধু অক্ষর, সংখ্যা, . _ @ -)।'),
                422
            );
        }
        if (Database::one('SELECT id FROM users WHERE username = ?', array($username))) {
            return json_response($response, array('error' => 'এই ইউজারনেম ইতিমধ্যে ব্যবহৃত।'), 409);
        }

        $password = isset($body['password']) ? (string) $body['password'] : '';
        if (strlen($password) < 6) {
            return json_response($response, array('error' => 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।'), 422);
        }

        $roleId = $this->resolveRoleId(isset($body['role_id']) ? $body['role_id'] : 0);
        if ($roleId === null) {
            return json_response($response, array('error' => 'একটি বৈধ রোল নির্বাচন করুন।'), 422);
        }

        $displayName = trim(isset($body['display_name']) ? (string) $body['display_name'] : '');
        if ($displayName === '') {
            $displayName = $username;
        }

        $email = $this->normalizeEmail(isset($body['email']) ? (string) $body['email'] : '');
        if ($email !== '' && !$this->validEmail($email)) {
            return json_response($response, array('error' => 'সঠিক ইমেইল ঠিকানা দিন।'), 422);
        }
        if ($email !== '' && Database::one('SELECT id FROM users WHERE email = ?', array($email))) {
            return json_response($response, array('error' => 'এই ইমেইল ইতিমধ্যে অন্য অ্যাকাউন্টে ব্যবহৃত।'), 409);
        }

        $avatar = $this->normalizeAvatar(isset($body['avatar']) ? $body['avatar'] : '');
        if ($avatar === null) {
            return json_response($response, array('error' => 'প্রোফাইল ছবির ঠিকানা সঠিক নয়।'), 422);
        }

        $isActive = array_key_exists('is_active', $body) ? ((int) (bool) $body['is_active']) : 1;

        Database::query(
            'INSERT INTO users (username, password_hash, display_name, email, avatar, role_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
            array($username, password_hash($password, PASSWORD_DEFAULT), $displayName, $email !== '' ? $email : null, $avatar, $roleId, $isActive)
        );

        $id = (int) Database::pdo()->lastInsertId();
        $row = $this->find($id);
        $viewer = $request->getAttribute('adminUser');
        Events::emit('user.created', 'user', (string) $id, array(
            'id' => $id,
            'username' => (string) $row['username'],
            'displayName' => (string) $row['display_name'],
        ));
        return json_response($response, $this->serialize($row, (int) $viewer['id']), 201);
    }

    public function update(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'users.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $viewer = $request->getAttribute('adminUser');
        $row = $this->find($id);
        if (!$row) {
            return json_response($response, array('error' => 'ব্যবহারকারী পাওয়া যায়নি।'), 404);
        }

        $body = (array) $request->getParsedBody();

        $username = array_key_exists('username', $body)
            ? trim((string) $body['username'])
            : (string) $row['username'];
        if (!self::validUsername($username)) {
            return json_response(
                $response,
                array('error' => 'ইউজারনেম ৩–৬৪ অক্ষরের হতে হবে (শুধু অক্ষর, সংখ্যা, . _ @ -)।'),
                422
            );
        }
        $clash = Database::one('SELECT id FROM users WHERE username = ? AND id <> ?', array($username, $id));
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
            $email = $this->normalizeEmail((string) $body['email']);
        } else {
            $email = $row['email'] !== null ? (string) $row['email'] : '';
        }
        if ($email !== '' && !$this->validEmail($email)) {
            return json_response($response, array('error' => 'সঠিক ইমেইল ঠিকানা দিন।'), 422);
        }
        if ($email !== '' && Database::one('SELECT id FROM users WHERE email = ? AND id <> ?', array($email, $id))) {
            return json_response($response, array('error' => 'এই ইমেইল ইতিমধ্যে অন্য অ্যাকাউন্টে ব্যবহৃত।'), 409);
        }
        $emailValue = $email !== '' ? $email : null;

        if (array_key_exists('avatar', $body)) {
            $avatar = $this->normalizeAvatar($body['avatar']);
            if ($avatar === null) {
                return json_response($response, array('error' => 'প্রোফাইল ছবির ঠিকানা সঠিক নয়।'), 422);
            }
        } else {
            $avatar = isset($row['avatar']) ? (string) $row['avatar'] : '';
        }

        $roleId = array_key_exists('role_id', $body)
            ? $this->resolveRoleId($body['role_id'])
            : ($row['role_id'] !== null ? (int) $row['role_id'] : null);
        if ($roleId === null) {
            return json_response($response, array('error' => 'একটি বৈধ রোল নির্বাচন করুন।'), 422);
        }

        $isActive = array_key_exists('is_active', $body)
            ? ((int) (bool) $body['is_active'])
            : (int) $row['is_active'];

        if ($id === (int) $viewer['id'] && !$isActive) {
            return json_response($response, array('error' => 'নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না।'), 422);
        }
        $newRoleSlug = (string) Database::value('SELECT slug FROM roles WHERE id = ?', array($roleId));
        $wasAdmin = $row['role_slug'] === 'admin';

        // Guard rails: never let the last active admin lose access.
        if ($id === (int) $viewer['id'] && $wasAdmin && $newRoleSlug !== 'admin') {
            return json_response($response, array('error' => 'নিজের অ্যাডমিন রোল পরিবর্তন করা যাবে না।'), 422);
        }
        if ($wasAdmin && ($newRoleSlug !== 'admin' || !$isActive) && $this->activeAdminCount($id) === 0) {
            return json_response($response, array('error' => 'অন্তত একজন সক্রিয় অ্যাডমিন থাকতে হবে।'), 422);
        }

        $password = isset($body['password']) ? (string) $body['password'] : '';
        $passwordSet = $password !== '';
        if ($passwordSet && strlen($password) < 6) {
            return json_response($response, array('error' => 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।'), 422);
        }

        if ($passwordSet) {
            Database::query(
                'UPDATE users SET username = ?, display_name = ?, email = ?, avatar = ?, role_id = ?, is_active = ?, password_hash = ? WHERE id = ?',
                array($username, $displayName, $emailValue, $avatar, $roleId, $isActive, password_hash($password, PASSWORD_DEFAULT), $id)
            );
        } else {
            Database::query(
                'UPDATE users SET username = ?, display_name = ?, email = ?, avatar = ?, role_id = ?, is_active = ? WHERE id = ?',
                array($username, $displayName, $emailValue, $avatar, $roleId, $isActive, $id)
            );
        }

        // Revoke sessions when the account is deactivated or its password was
        // reset by someone else (keep the current session when self-editing).
        if (!$isActive || ($passwordSet && $id !== (int) $viewer['id'])) {
            Auth::revokeUserTokens($id);
        }

        $fresh = $this->find($id);
        Events::emit('user.updated', 'user', (string) $id, array(
            'id' => $id,
            'username' => (string) $fresh['username'],
            'displayName' => (string) $fresh['display_name'],
            'isActive' => (int) $fresh['is_active'] === 1,
        ));
        return json_response($response, $this->serialize($fresh, (int) $viewer['id']));
    }

    public function delete(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'users.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $viewer = $request->getAttribute('adminUser');
        $row = $this->find($id);
        if (!$row) {
            return json_response($response, array('error' => 'ব্যবহারকারী পাওয়া যায়নি।'), 404);
        }
        if ($id === (int) $viewer['id']) {
            return json_response($response, array('error' => 'নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না।'), 422);
        }
        if ($row['role_slug'] === 'admin' && (int) $row['is_active'] === 1 && $this->activeAdminCount($id) === 0) {
            return json_response($response, array('error' => 'শেষ সক্রিয় অ্যাডমিন মুছে ফেলা যাবে না।'), 422);
        }

        Database::query('DELETE FROM password_resets WHERE user_id = ?', array($id));
        Database::query('DELETE FROM users WHERE id = ?', array($id));
        Events::emit('user.deleted', 'user', (string) $id, array(
            'id' => $id,
            'username' => (string) $row['username'],
            'displayName' => (string) $row['display_name'],
        ));
        return json_response($response, array('ok' => true));
    }

    /* ------------------------------ helpers ------------------------------ */

    private function find($id)
    {
        return Database::one(
            'SELECT u.id, u.username, u.display_name, u.email, u.avatar, u.role_id, u.is_active,
                    u.last_login_at, u.created_at,
                    r.name AS role_name, r.slug AS role_slug
             FROM users u LEFT JOIN roles r ON r.id = u.role_id
             WHERE u.id = ?',
            array((int) $id)
        );
    }

    private function serialize($row, $viewerId)
    {
        return array(
            'id' => (int) $row['id'],
            'username' => (string) $row['username'],
            'displayName' => (string) $row['display_name'],
            'email' => $row['email'] !== null ? (string) $row['email'] : '',
            'avatar' => isset($row['avatar']) && $row['avatar'] !== null ? (string) $row['avatar'] : '',
            'roleId' => $row['role_id'] !== null ? (int) $row['role_id'] : null,
            'roleName' => $row['role_name'] !== null ? (string) $row['role_name'] : null,
            'roleSlug' => $row['role_slug'] !== null ? (string) $row['role_slug'] : null,
            'isActive' => (int) $row['is_active'] === 1,
            'lastLoginAt' => $row['last_login_at'],
            'createdAt' => $row['created_at'],
            'isSelf' => (int) $row['id'] === (int) $viewerId,
        );
    }

    private function normalizeEmail($email)
    {
        return strtolower(trim((string) $email));
    }

    /** Normalize a profile photo path; returns null when invalid. */
    private function normalizeAvatar($value)
    {
        $avatar = trim((string) $value);
        if ($avatar === '') {
            return '';
        }
        $avatar = \App\Media::normalize($avatar);
        if (mb_strlen($avatar, 'UTF-8') > 600
            || ($avatar[0] !== '/' && !preg_match('#^https?://#i', $avatar))) {
            return null;
        }
        return $avatar;
    }

    private function validEmail($email)
    {
        return filter_var($email, FILTER_VALIDATE_EMAIL) && mb_strlen($email, 'UTF-8') <= 190;
    }

    private static function validUsername($username)
    {
        $len = mb_strlen($username, 'UTF-8');
        if ($len < 3 || $len > 64) {
            return false;
        }
        return (bool) preg_match('/^[\p{L}\p{M}\p{N}._@-]+$/u', $username);
    }

    private function resolveRoleId($value)
    {
        $id = (int) $value;
        if ($id <= 0) {
            return null;
        }
        return Database::one('SELECT id FROM roles WHERE id = ?', array($id)) ? $id : null;
    }

    /** Active users holding the admin role, optionally excluding one user. */
    private function activeAdminCount($excludeUserId = 0)
    {
        return (int) Database::value(
            "SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id
             WHERE r.slug = 'admin' AND u.is_active = 1 AND u.id <> ?",
            array((int) $excludeUserId)
        );
    }
}
