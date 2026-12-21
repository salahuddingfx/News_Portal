<?php

namespace App\Admin;

use App\Database;
use App\Events;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/** Admin category CRUD — JSON endpoints for the React panel. */
class CategoryController
{
    public function index(Request $request, Response $response): Response
    {
        // Post editors need the category list for the post form's dropdown.
        if (($deny = Rbac::deny($request, $response, array(
            'categories.manage', 'posts.view', 'posts.create', 'posts.edit',
        ))) !== null) {
            return $deny;
        }
        $rows = Database::all(
            'SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count
             FROM categories c ORDER BY c.name ASC'
        );

        $items = array();
        foreach ($rows as $row) {
            $items[] = $this->serialize($row);
        }
        return json_response($response, array('items' => $items));
    }

    public function store(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'categories.manage')) !== null) {
            return $deny;
        }
        $body = (array) $request->getParsedBody();
        $name = trim(isset($body['name']) ? (string) $body['name'] : '');
        if ($name === '') {
            return json_response($response, array('error' => 'ক্যাটাগরির নাম লাগবে।'), 422);
        }

        try {
            Database::query(
                'INSERT INTO categories (name, slug, meta_title, meta_description) VALUES (?, ?, ?, ?)',
                array(
                    $name,
                    $this->slugify($name),
                    trim(isset($body['meta_title']) ? (string) $body['meta_title'] : ''),
                    trim(isset($body['meta_description']) ? (string) $body['meta_description'] : ''),
                )
            );
        } catch (\PDOException $e) {
            return json_response($response, array('error' => 'ক্যাটাগরি যোগ করা যায়নি (নাম/স্লাগ ইতিমধ্যে আছে)।'), 409);
        }

        $id = (int) Database::pdo()->lastInsertId();
        $row = Database::one(
            'SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count
             FROM categories c WHERE c.id = ?',
            array($id)
        );
        Events::emit('category.created', 'category', (string) $row['id'], array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
        ));
        return json_response($response, $this->serialize($row), 201);
    }

    public function update(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'categories.manage')) !== null) {
            return $deny;
        }
        $row = Database::one('SELECT * FROM categories WHERE id = ?', array((int) $args['id']));
        if (!$row) {
            return json_response($response, array('error' => 'ক্যাটাগরি পাওয়া যায়নি।'), 404);
        }

        $body = (array) $request->getParsedBody();
        $name = trim(isset($body['name']) ? (string) $body['name'] : '');
        if ($name === '') {
            return json_response($response, array('error' => 'ক্যাটাগরির নাম লাগবে।'), 422);
        }

        Database::query(
            'UPDATE categories SET name = ?, meta_title = ?, meta_description = ? WHERE id = ?',
            array(
                $name,
                trim(isset($body['meta_title']) ? (string) $body['meta_title'] : ''),
                trim(isset($body['meta_description']) ? (string) $body['meta_description'] : ''),
                (int) $args['id'],
            )
        );

        $row = Database::one(
            'SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count
             FROM categories c WHERE c.id = ?',
            array((int) $args['id'])
        );
        Events::emit('category.updated', 'category', (string) $row['id'], array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
        ));
        return json_response($response, $this->serialize($row));
    }

    public function delete(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'categories.manage')) !== null) {
            return $deny;
        }
        $row = Database::one('SELECT id, name, slug FROM categories WHERE id = ?', array((int) $args['id']));
        if (!$row) {
            return json_response($response, array('error' => 'ক্যাটাগরি পাওয়া যায়নি।'), 404);
        }
        // Posts keep their content; category_id becomes NULL (ON DELETE SET NULL).
        Database::query('DELETE FROM categories WHERE id = ?', array((int) $args['id']));
        Events::emit('category.deleted', 'category', (string) $row['id'], array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
        ));
        return json_response($response, array('ok' => true));
    }

    private function serialize($row)
    {
        return array(
            'id' => (int) $row['id'],
            'wpId' => $row['wp_id'] !== null ? (int) $row['wp_id'] : null,
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
            'metaTitle' => (string) $row['meta_title'],
            'metaDescription' => (string) ($row['meta_description'] ?? ''),
            'postCount' => (int) ($row['post_count'] ?? 0),
        );
    }

    /** Unicode-safe: keeps Bengali letters AND conjunct/vowel marks (\p{M}). */
    private function slugify($name)
    {
        $slug = strtolower(trim((string) $name));
        $slug = preg_replace('/[^\p{L}\p{M}\p{N}]+/u', '-', $slug);
        $slug = trim((string) $slug, '-');
        return $slug !== '' ? $slug : 'category-' . time();
    }
}
