<?php

namespace App;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Permission catalog + checks for the admin panel's RBAC.
 *
 * A role stores a JSON array of permission keys (see CATALOG). Users get one
 * role (users.role_id). The seeded "admin" role (slug `admin`, is_system) is
 * implicitly allowed every permission so it can never lock itself out.
 */
class Rbac
{
    /** Permission key => Bengali label (order = display order in the admin). */
    const CATALOG = array(
        'dashboard.view' => 'ড্যাশবোর্ড দেখা',
        'posts.view' => 'খবরের তালিকা দেখা',
        'posts.create' => 'নতুন খবর যোগ করা',
        'posts.edit' => 'খবর সম্পাদনা করা',
        'posts.delete' => 'খবর মুছে ফেলা / ট্র্যাশ',
        'categories.manage' => 'ক্যাটাগরি ব্যবস্থাপনা',
        'settings.manage' => 'সাইট সেটিংস ও আপলোড',
        'contact.manage' => 'যোগাযোগ বার্তা ও চাকরির আবেদন দেখভাল',
        'users.manage' => 'ব্যবহারকারী ব্যবস্থাপনা',
        'roles.manage' => 'রোল ও অনুমতি ব্যবস্থাপনা',
    );

    /** @return array<int, array{key: string, label: string}> */
    public static function catalog()
    {
        $out = array();
        foreach (self::CATALOG as $key => $label) {
            $out[] = array('key' => $key, 'label' => $label);
        }
        return $out;
    }

    /** @return string[] */
    public static function allPermissions()
    {
        return array_keys(self::CATALOG);
    }

    /**
     * Keep only known permission keys, de-duplicated, in catalog order.
     *
     * @param mixed $input JSON string or array from a request/DB row
     * @return string[]
     */
    public static function cleanPermissions($input)
    {
        if (is_string($input)) {
            $decoded = json_decode($input, true);
            $input = is_array($decoded) ? $decoded : array();
        }
        if (!is_array($input)) {
            return array();
        }
        $wanted = array();
        foreach ($input as $perm) {
            if (is_string($perm)) {
                $wanted[$perm] = true;
            }
        }
        $out = array();
        foreach (self::allPermissions() as $perm) {
            if (isset($wanted[$perm])) {
                $out[] = $perm;
            }
        }
        return $out;
    }

    /**
     * Permissions for a user array as built by Auth::userFromToken().
     *
     * @return string[]
     */
    public static function userPermissions($user)
    {
        if (!$user) {
            return array();
        }
        if (isset($user['roleSlug']) && $user['roleSlug'] === 'admin') {
            return self::allPermissions();
        }
        $perms = isset($user['permissions']) && is_array($user['permissions'])
            ? $user['permissions']
            : self::cleanPermissions(isset($user['role_permissions']) ? $user['role_permissions'] : '[]');
        return self::cleanPermissions($perms);
    }

    /** Whether the admin user has the given permission. */
    public static function can($user, $permission)
    {
        if (!$user) {
            return false;
        }
        if (isset($user['roleSlug']) && $user['roleSlug'] === 'admin') {
            return true;
        }
        return in_array($permission, self::userPermissions($user), true);
    }

    /** Whether the admin user has at least one of the given permissions. */
    public static function canAny($user, array $permissions)
    {
        foreach ($permissions as $permission) {
            if (self::can($user, $permission)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Returns a 403 JSON response when the current admin lacks the permission
     * (or none of the permissions when an array is given); null when allowed.
     *
     * @param string|string[] $permission
     * @return Response|null
     */
    public static function deny(Request $request, Response $response, $permission)
    {
        $user = $request->getAttribute('adminUser');
        $allowed = is_array($permission)
            ? self::canAny($user, $permission)
            : self::can($user, $permission);
        if ($allowed) {
            return null;
        }
        return json_response($response, array('error' => 'এই কাজের অনুমতি আপনার নেই।'), 403);
    }
}
