<?php

namespace App\Admin;

use App\Database;
use App\Events;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Roles + permissions manager.
 *
 * GET  /api/admin/roles               — roles with user counts + permission catalog
 * POST /api/admin/roles               — create {name, description, permissions[]}
 * POST /api/admin/roles/{id}          — update (system role is locked)
 * POST /api/admin/roles/{id}/delete   — delete (system role / role in use blocked)
 *
 * Listing needs `roles.manage` (or `users.manage`, so the user manager can
 * offer a role picker); mutations always need `roles.manage`.
 */
class RoleController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, array('roles.manage', 'users.manage'))) !== null) {
            return $deny;
        }

        $rows = Database::all(
            'SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
             FROM roles r ORDER BY r.is_system DESC, r.id ASC'
        );

        $items = array();
        foreach ($rows as $row) {
            $items[] = $this->serialize($row);
        }
        return json_response($response, array('items' => $items, 'catalog' => Rbac::catalog()));
    }

    public function store(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'roles.manage')) !== null) {
            return $deny;
        }
        $body = (array) $request->getParsedBody();
        $name = trim(isset($body['name']) ? (string) $body['name'] : '');
        if ($name === '' || mb_strlen($name, 'UTF-8') > 64) {
            return json_response($response, array('error' => 'রোলের নাম লাগবে (সর্বোচ্চ ৬৪ অক্ষর)।'), 422);
        }

        $description = trim(isset($body['description']) ? (string) $body['description'] : '');
        if (mb_strlen($description, 'UTF-8') > 255) {
            return json_response($response, array('error' => 'বর্ণনা সর্বোচ্চ ২৫৫ অক্ষরের হতে পারে।'), 422);
        }

        $permissions = Rbac::cleanPermissions(isset($body['permissions']) ? $body['permissions'] : array());
        $slug = $this->uniqueSlug($this->slugify($name));

        Database::query(
            'INSERT INTO roles (name, slug, description, permissions, is_system) VALUES (?, ?, ?, ?, 0)',
            array($name, $slug, $description, json_encode($permissions, JSON_UNESCAPED_UNICODE))
        );

        $id = (int) Database::pdo()->lastInsertId();
        $row = $this->find($id);
        Events::emit('role.created', 'role', (string) $id, array(
            'id' => $id,
            'name' => (string) $row['name'],
        ));
        return json_response($response, $this->serialize($row), 201);
    }

    public function update(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'roles.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $row = $this->find($id);
        if (!$row) {
            return json_response($response, array('error' => 'রোল পাওয়া যায়নি।'), 404);
        }
        if ((int) $row['is_system'] === 1) {
            return json_response($response, array('error' => 'সিস্টেম রোল পরিবর্তন করা যায় না।'), 422);
        }

        $body = (array) $request->getParsedBody();
        $name = trim(isset($body['name']) ? (string) $body['name'] : '');
        if ($name === '' || mb_strlen($name, 'UTF-8') > 64) {
            return json_response($response, array('error' => 'রোলের নাম লাগবে (সর্বোচ্চ ৬৪ অক্ষর)।'), 422);
        }
        $description = trim(isset($body['description']) ? (string) $body['description'] : '');
        if (mb_strlen($description, 'UTF-8') > 255) {
            return json_response($response, array('error' => 'বর্ণনা সর্বোচ্চ ২৫৫ অক্ষরের হতে পারে।'), 422);
        }
        $permissions = Rbac::cleanPermissions(isset($body['permissions']) ? $body['permissions'] : array());

        Database::query(
            'UPDATE roles SET name = ?, description = ?, permissions = ? WHERE id = ?',
            array($name, $description, json_encode($permissions, JSON_UNESCAPED_UNICODE), $id)
        );

        $fresh = $this->find($id);
        Events::emit('role.updated', 'role', (string) $id, array(
            'id' => $id,
            'name' => (string) $fresh['name'],
        ));
        return json_response($response, $this->serialize($fresh));
    }

    public function delete(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'roles.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $row = $this->find($id);
        if (!$row) {
            return json_response($response, array('error' => 'রোল পাওয়া যায়নি।'), 404);
        }
        if ((int) $row['is_system'] === 1) {
            return json_response($response, array('error' => 'সিস্টেম রোল মুছে ফেলা যায় না।'), 422);
        }
        $inUse = (int) $row['user_count'];
        if ($inUse > 0) {
            return json_response(
                $response,
                array('error' => "এই রোলে {$inUse} জন ব্যবহারকারী আছে — আগে তাদের অন্য রোলে সরান।"),
                422
            );
        }

        Database::query('DELETE FROM roles WHERE id = ?', array($id));
        Events::emit('role.deleted', 'role', (string) $id, array(
            'id' => $id,
            'name' => (string) $row['name'],
        ));
        return json_response($response, array('ok' => true));
    }

    /* ------------------------------ helpers ------------------------------ */

    private function find($id)
    {
        return Database::one(
            'SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
             FROM roles r WHERE r.id = ?',
            array((int) $id)
        );
    }

    private function serialize($row)
    {
        return array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
            'description' => (string) $row['description'],
            'permissions' => Rbac::cleanPermissions(isset($row['permissions']) ? $row['permissions'] : '[]'),
            'isSystem' => (int) $row['is_system'] === 1,
            'isAdmin' => $row['slug'] === 'admin',
            'userCount' => (int) ($row['user_count'] ?? 0),
        );
    }

    /** Unicode-safe slug (keeps Bengali letters + conjunct marks). */
    private function slugify($name)
    {
        $slug = strtolower(trim((string) $name));
        $slug = preg_replace('/[^\p{L}\p{M}\p{N}]+/u', '-', $slug);
        $slug = trim((string) $slug, '-');
        return $slug !== '' ? $slug : 'role-' . time();
    }

    private function uniqueSlug($base)
    {
        $slug = $base;
        $i = 2;
        while (Database::one('SELECT id FROM roles WHERE slug = ?', array($slug))) {
            $slug = $base . '-' . $i;
            $i++;
        }
        return $slug;
    }
}
