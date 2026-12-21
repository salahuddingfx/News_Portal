<?php

namespace App\Admin;

use App\Database;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/** GET /api/admin/stats — dashboard numbers + recently updated posts. */
class DashboardController
{
    public function stats(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'dashboard.view')) !== null) {
            return $deny;
        }
        $stats = array(
            'published' => (int) Database::value("SELECT COUNT(*) FROM posts WHERE status = 'publish'"),
            'draft' => (int) Database::value("SELECT COUNT(*) FROM posts WHERE status = 'draft'"),
            'trash' => (int) Database::value("SELECT COUNT(*) FROM posts WHERE status = 'trash'"),
            'categories' => (int) Database::value('SELECT COUNT(*) FROM categories'),
            'users' => (int) Database::value('SELECT COUNT(*) FROM users'),
        );

        $recent = array();
        foreach (Database::all(
            'SELECT id, wp_id, title, status, updated_at FROM posts ORDER BY updated_at DESC LIMIT 8'
        ) as $row) {
            $recent[] = array(
                'id' => (int) $row['id'],
                'wpId' => (int) $row['wp_id'],
                'title' => $row['title'],
                'status' => $row['status'],
                'updatedAt' => $row['updated_at'],
            );
        }

        return json_response($response, array('stats' => $stats, 'recent' => $recent));
    }
}
