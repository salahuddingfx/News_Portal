<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use App\Helpers;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class DashboardController
{
    public function index(Request $request, Response $response): Response
    {
        if (!Auth::check()) {
            Helpers::redirect('/admin/login');
        }

        $stats = array(
            'published' => (int) Database::value("SELECT COUNT(*) FROM posts WHERE status = 'publish'"),
            'draft' => (int) Database::value("SELECT COUNT(*) FROM posts WHERE status = 'draft'"),
            'trash' => (int) Database::value("SELECT COUNT(*) FROM posts WHERE status = 'trash'"),
            'categories' => (int) Database::value('SELECT COUNT(*) FROM categories'),
            'users' => (int) Database::value('SELECT COUNT(*) FROM users'),
        );

        $recent = Database::all(
            "SELECT id, wp_id, title, status, published_at, updated_at
             FROM posts ORDER BY updated_at DESC LIMIT 8"
        );

        View::render('dashboard', array(
            'stats' => $stats,
            'recent' => $recent,
            'flash' => Helpers::pullFlash(),
            'active' => 'dashboard',
            'user' => Auth::user(),
        ));
        return $response;
    }
}
