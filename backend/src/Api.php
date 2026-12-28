<?php

namespace App;

/**
 * Public REST API consumed by the Next.js frontend (src/lib/cms.ts).
 * JSON shapes mirror what the frontend mappers expect.
 */
class Api
{
    /** GET /api/posts — list. Params: per_page, page, category (comma names/slugs), search, status. */
    public static function posts($params)
    {
        $perPage = (int) (isset($params['per_page']) ? $params['per_page'] : 10);
        if ($perPage < 1) {
            $perPage = 10;
        }
        if ($perPage > 100) {
            $perPage = 100;
        }
        $page = (int) (isset($params['page']) ? $params['page'] : 1);
        if ($page < 1) {
            $page = 1;
        }
        $status = isset($params['status']) ? $params['status'] : 'publish';
        if (!in_array($status, array('publish', 'draft', 'trash'), true)) {
            $status = 'publish';
        }

        $where = array('p.status = ?');
        $args = array($status);

        if (!empty($params['category'])) {
            $candidates = array_values(array_filter(array_map('trim', explode(',', $params['category'])), 'strlen'));
            if ($candidates) {
                $marks = implode(',', array_fill(0, count($candidates), '?'));
                $where[] = "(c.name IN ($marks) OR c.slug IN ($marks))";
                foreach ($candidates as $candidate) {
                    $args[] = $candidate;
                    $args[] = $candidate;
                }
            }
        }

        if (!empty($params['tag'])) {
            $tags = array_values(array_filter(array_map('trim', explode(',', (string) $params['tag'])), 'strlen'));
            if ($tags) {
                $tagClauses = array();
                foreach ($tags as $tag) {
                    $escaped = str_replace(array('\\', '%', '_'), array('\\\\', '\\%', '\\_'), $tag);
                    $tagClauses[] = "CONCAT(',', REPLACE(REPLACE(p.tags, ', ', ','), ' ,', ','), ',') LIKE ?";
                    $args[] = '%,' . $escaped . ',%';
                }
                $where[] = '(' . implode(' OR ', $tagClauses) . ')';
            }
        }

        if (!empty($params['search'])) {
            $where[] = '(p.title LIKE ? OR p.excerpt LIKE ? OR p.content LIKE ? OR p.tags LIKE ?)';
            $like = '%' . $params['search'] . '%';
            $args[] = $like;
            $args[] = $like;
            $args[] = $like;
            $args[] = $like;
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) Database::value(
            "SELECT COUNT(*) FROM posts p LEFT JOIN categories c ON c.id = p.category_id WHERE $whereSql",
            $args
        );

        $offset = ($page - 1) * $perPage;
        $rows = Database::all(
            "SELECT p.*, c.name AS category_name, c.slug AS category_slug
             FROM posts p LEFT JOIN categories c ON c.id = p.category_id
             WHERE $whereSql
             ORDER BY p.published_at DESC, p.id DESC
             LIMIT $perPage OFFSET $offset",
            $args
        );

        $items = array();
        foreach ($rows as $row) {
            $items[] = self::serializePost($row);
        }

        return array(
            'items' => $items,
            'total' => $total,
            'page' => $page,
            'per_page' => $perPage,
        );
    }

    /** GET /api/posts/{id} — single published post by public id. */
    public static function post($wpId)
    {
        $row = Database::one(
            "SELECT p.*, c.name AS category_name, c.slug AS category_slug
             FROM posts p LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.wp_id = ? AND p.status = 'publish'",
            array((int) $wpId)
        );
        return $row ? self::serializePost($row) : null;
    }

    /** GET /api/categories — published-post counts included. */
    public static function categories()
    {
        $rows = Database::all(
            'SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND p.status = \'publish\') AS post_count
             FROM categories c ORDER BY c.name ASC'
        );
        $items = array();
        foreach ($rows as $row) {
            $items[] = array(
                'id' => (int) $row['id'],
                'name' => $row['name'],
                'slug' => $row['slug'],
                'metaTitle' => (string) $row['meta_title'],
                'metaDescription' => (string) $row['meta_description'],
                'postCount' => (int) $row['post_count'],
            );
        }
        return array('items' => $items);
    }

    /** GET /api/headlines?limit=5 — latest published posts for the header ticker. */
    public static function headlines($limit)
    {
        $limit = (int) $limit;
        if ($limit < 1) {
            $limit = 5;
        }
        if ($limit > 20) {
            $limit = 20;
        }
        $rows = Database::all(
            "SELECT p.*, c.name AS category_name, c.slug AS category_slug
             FROM posts p LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.status = 'publish'
             ORDER BY p.published_at DESC, p.id DESC
             LIMIT $limit"
        );
        $items = array();
        foreach ($rows as $row) {
            $items[] = array(
                'id' => (string) $row['wp_id'],
                'title' => $row['title'],
                'image' => (string) $row['image'],
                'time' => $row['published_at'],
            );
        }
        return array('items' => $items);
    }

    private static function serializePost($row)
    {
        $tags = array();
        foreach (explode(',', (string) $row['tags']) as $tag) {
            $tag = trim($tag);
            if ($tag !== '') {
                $tags[] = $tag;
            }
        }

        $date = null;
        if (!empty($row['published_at'])) {
            // WP stores site-local time (Asia/Dhaka) — expose with explicit offset.
            $date = str_replace(' ', 'T', substr($row['published_at'], 0, 19)) . '+06:00';
        }

        return array(
            'id' => (string) $row['wp_id'],
            'date' => $date,
            'title' => $row['title'],
            'excerpt' => trim(strip_tags((string) $row['excerpt'])),
            'content' => (string) $row['content'],
            'image' => (string) $row['image'],
            'imageAlt' => (string) $row['image_alt'],
            'category' => $row['category_name'] !== null
                ? array('name' => $row['category_name'], 'slug' => $row['category_slug'])
                : null,
            'tags' => $tags,
            'author' => (string) $row['author'],
            'status' => $row['status'],
        );
    }
}
