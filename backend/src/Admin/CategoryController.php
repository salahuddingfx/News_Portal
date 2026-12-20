<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use App\Helpers;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class CategoryController
{
    public function index(Request $request, Response $response): Response
    {
        if (!Auth::check()) {
            Helpers::redirect('/admin/login');
        }

        $rows = Database::all(
            'SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count
             FROM categories c ORDER BY c.name ASC'
        );

        View::render('categories/index', array(
            'rows' => $rows,
            'flash' => Helpers::pullFlash(),
            'active' => 'categories',
            'user' => Auth::user(),
        ));
        return $response;
    }

    public function store(Request $request, Response $response): Response
    {
        $this->guard();
        $body = (array) $request->getParsedBody();
        $name = trim(isset($body['name']) ? (string) $body['name'] : '');
        if ($name === '') {
            Helpers::flash('error', 'ক্যাটাগরির নাম লাগবে।');
            Helpers::redirect('/admin/categories');
        }

        $slug = $this->slugify($name);
        try {
            Database::query(
                'INSERT INTO categories (name, slug, meta_title, meta_description) VALUES (?, ?, ?, ?)',
                array(
                    $name,
                    $slug,
                    trim(isset($body['meta_title']) ? (string) $body['meta_title'] : ''),
                    trim(isset($body['meta_description']) ? (string) $body['meta_description'] : ''),
                )
            );
            Helpers::flash('success', 'ক্যাটাগরি যোগ হয়েছে।');
        } catch (\PDOException $e) {
            Helpers::flash('error', 'ক্যাটাগরি যোগ করা যায়নি (স্লাগ ইতিমধ্যে আছে)।');
        }
        Helpers::redirect('/admin/categories');
    }

    public function update(Request $request, Response $response, $args): Response
    {
        $this->guard();
        $body = (array) $request->getParsedBody();
        $name = trim(isset($body['name']) ? (string) $body['name'] : '');
        if ($name === '') {
            Helpers::flash('error', 'ক্যাটাগরির নাম লাগবে।');
            Helpers::redirect('/admin/categories');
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
        Helpers::flash('success', 'ক্যাটাগরি আপডেট হয়েছে।');
        Helpers::redirect('/admin/categories');
    }

    public function delete(Request $request, Response $response, $args): Response
    {
        $this->guard();
        Database::query('DELETE FROM categories WHERE id = ?', array((int) $args['id']));
        Helpers::flash('success', 'ক্যাটাগরি মুছে ফেলা হয়েছে (খবরগুলো থেকে আলাদা হয়ে গেছে)।');
        Helpers::redirect('/admin/categories');
    }

    private function guard()
    {
        if (!Auth::check()) {
            Helpers::redirect('/admin/login');
        }
    }

    /** Bengali-safe slug: keeps Unicode letters, replaces spaces/dots with hyphens. */
    private function slugify($name)
    {
        $slug = strtolower(trim((string) $name));
        $slug = preg_replace('/[^\p{L}\p{N}]+/u', '-', $slug);
        $slug = trim((string) $slug, '-');
        return $slug !== '' ? $slug : 'category-' . time();
    }
}
