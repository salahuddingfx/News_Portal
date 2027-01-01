<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use App\Events;
use App\Media;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/** Admin news CRUD — JSON endpoints for the React panel. */
class PostController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'posts.view')) !== null) {
            return $deny;
        }
        $params = $request->getQueryParams();
        $status = isset($params['status']) ? (string) $params['status'] : '';
        if (!in_array($status, array('publish', 'draft', 'trash'), true)) {
            $status = '';
        }
        $search = trim(isset($params['q']) ? (string) $params['q'] : '');

        $where = array('1=1');
        $args = array();
        if ($status !== '') {
            $where[] = 'p.status = ?';
            $args[] = $status;
        }
        if ($search !== '') {
            $where[] = '(p.title LIKE ? OR p.tags LIKE ? OR p.author LIKE ?)';
            $args[] = '%' . $search . '%';
            $args[] = '%' . $search . '%';
            $args[] = '%' . $search . '%';
        }

        $rows = Database::all(
            'SELECT p.id, p.wp_id, p.title, p.status, p.image, p.category_id, p.tags, p.author,
                    p.published_at, p.updated_at, c.name AS category_name
             FROM posts p LEFT JOIN categories c ON c.id = p.category_id
             WHERE ' . implode(' AND ', $where) . '
             ORDER BY p.published_at DESC, p.id DESC
             LIMIT 300',
            $args
        );

        $items = array();
        foreach ($rows as $row) {
            $items[] = $this->serialize($row);
        }

        return json_response($response, array('items' => $items));
    }

    public function show(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'posts.view')) !== null) {
            return $deny;
        }
        $row = Database::one(
            'SELECT p.*, c.name AS category_name
             FROM posts p LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.id = ?',
            array((int) $args['id'])
        );
        if (!$row) {
            return json_response($response, array('error' => 'খবর পাওয়া যায়নি।'), 404);
        }
        $post = $this->serialize($row);
        $post['excerpt'] = (string) $row['excerpt'];
        $post['content'] = (string) $row['content'];
        $post['imageAlt'] = (string) $row['image_alt'];
        return json_response($response, $post);
    }

    public function store(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'posts.create')) !== null) {
            return $deny;
        }
        $user = $request->getAttribute('adminUser');
        $data = $this->validated($request, $user);
        if (isset($data['_error'])) {
            return json_response($response, array('error' => $data['_error']), 422);
        }

        $image = $this->uploadImage($request, $data['image_url']);

        Database::query(
            'INSERT INTO posts (wp_id, title, slug, excerpt, content, image, image_alt, category_id, tags, author, status, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            array(
                $this->nextWpId(),
                $data['title'],
                $this->slugify($data['title']),
                $data['excerpt'],
                Media::normalize($data['content']),
                $image,
                $data['image_alt'],
                $data['category_id'],
                $data['tags'],
                $data['author'],
                $data['status'],
                $data['published_at'],
            )
        );

        $id = (int) Database::pdo()->lastInsertId();
        $row = Database::one(
            'SELECT p.*, c.name AS category_name FROM posts p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?',
            array($id)
        );
        Events::emit('post.created', 'post', (string) $row['wp_id'], array(
            'id' => (int) $row['id'],
            'wpId' => (int) $row['wp_id'],
            'title' => (string) $row['title'],
            'status' => (string) $row['status'],
        ));
        return json_response($response, $this->serialize($row), 201);
    }

    public function update(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'posts.edit')) !== null) {
            return $deny;
        }
        $user = $request->getAttribute('adminUser');
        $post = Database::one('SELECT * FROM posts WHERE id = ?', array((int) $args['id']));
        if (!$post) {
            return json_response($response, array('error' => 'খবর পাওয়া যায়নি।'), 404);
        }

        $data = $this->validated($request, $user);
        if (isset($data['_error'])) {
            return json_response($response, array('error' => $data['_error']), 422);
        }

        $image = $this->uploadImage($request, $data['image_url']);
        if ($image === '') {
            $image = (string) $post['image'];
        }

        Database::query(
            'UPDATE posts SET title = ?, slug = ?, excerpt = ?, content = ?, image = ?, image_alt = ?,
             category_id = ?, tags = ?, author = ?, status = ?, published_at = ? WHERE id = ?',
            array(
                $data['title'],
                $this->slugify($data['title']),
                $data['excerpt'],
                Media::normalize($data['content']),
                $image,
                $data['image_alt'],
                $data['category_id'],
                $data['tags'],
                $data['author'],
                $data['status'],
                $data['published_at'],
                (int) $args['id'],
            )
        );

        $row = Database::one(
            'SELECT p.*, c.name AS category_name FROM posts p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?',
            array((int) $args['id'])
        );
        Events::emit('post.updated', 'post', (string) $row['wp_id'], array(
            'id' => (int) $row['id'],
            'wpId' => (int) $row['wp_id'],
            'title' => (string) $row['title'],
            'status' => (string) $row['status'],
        ));
        return json_response($response, $this->serialize($row));
    }

    /** Body {permanent?: true} — first call trashes, permanent=true deletes. */
    public function delete(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'posts.delete')) !== null) {
            return $deny;
        }
        $body = (array) $request->getParsedBody();
        $post = Database::one(
            'SELECT id, wp_id, title, status FROM posts WHERE id = ?',
            array((int) $args['id'])
        );
        if (!$post) {
            return json_response($response, array('error' => 'খবর পাওয়া যায়নি।'), 404);
        }

        $payload = array(
            'id' => (int) $post['id'],
            'wpId' => (int) $post['wp_id'],
            'title' => (string) $post['title'],
        );

        if (!empty($body['permanent']) || $post['status'] === 'trash') {
            Database::query('DELETE FROM posts WHERE id = ?', array((int) $args['id']));
            $payload['status'] = 'deleted';
            Events::emit('post.deleted', 'post', (string) $post['wp_id'], $payload);
            return json_response($response, array('ok' => true, 'deleted' => true));
        }

        Database::query("UPDATE posts SET status = 'trash' WHERE id = ?", array((int) $args['id']));
        $payload['status'] = 'trash';
        Events::emit('post.trashed', 'post', (string) $post['wp_id'], $payload);
        return json_response($response, array('ok' => true, 'trashed' => true));
    }

    /** Restores a trashed post as a draft (safe: it never auto-publishes). */
    public function restore(Request $request, Response $response, $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'posts.edit')) !== null) {
            return $deny;
        }
        $post = Database::one(
            'SELECT id, wp_id, title, status FROM posts WHERE id = ?',
            array((int) $args['id'])
        );
        if (!$post) {
            return json_response($response, array('error' => 'খবর পাওয়া যায়নি।'), 404);
        }
        if ($post['status'] !== 'trash') {
            return json_response($response, array('error' => 'এই খবরটি ট্র্যাশে নেই।'), 422);
        }

        Database::query("UPDATE posts SET status = 'draft' WHERE id = ?", array((int) $args['id']));
        Events::emit('post.updated', 'post', (string) $post['wp_id'], array(
            'id' => (int) $post['id'],
            'wpId' => (int) $post['wp_id'],
            'title' => (string) $post['title'],
            'status' => 'draft',
        ));
        return json_response($response, array('ok' => true, 'restored' => true, 'status' => 'draft'));
    }

    /* ------------------------------ helpers ------------------------------ */

    private function serialize($row)
    {
        return array(
            'id' => (int) $row['id'],
            'wpId' => (int) $row['wp_id'],
            'title' => (string) $row['title'],
            'excerpt' => isset($row['excerpt']) ? (string) $row['excerpt'] : '',
            'image' => (string) $row['image'],
            'categoryId' => $row['category_id'] !== null ? (int) $row['category_id'] : null,
            'categoryName' => isset($row['category_name']) ? $row['category_name'] : null,
            'tags' => (string) $row['tags'],
            'author' => (string) $row['author'],
            'status' => (string) $row['status'],
            'publishedAt' => $row['published_at'],
            'updatedAt' => $row['updated_at'],
        );
    }

    private function validated(Request $request, $user)
    {
        $body = (array) $request->getParsedBody();
        $get = function ($key, $default = '') use ($body) {
            return isset($body[$key]) ? trim((string) $body[$key]) : $default;
        };

        $title = $get('title');
        if ($title === '') {
            return array('_error' => 'শিরোনাম লাগবে।');
        }

        $status = $get('status', 'publish');
        if (!in_array($status, array('publish', 'draft', 'trash'), true)) {
            $status = 'publish';
        }

        $categoryId = (int) $get('category_id', 0);
        if ($categoryId && !Database::one('SELECT id FROM categories WHERE id = ?', array($categoryId))) {
            $categoryId = 0;
        }

        $publishedAt = $get('published_at');
        if ($publishedAt === '') {
            $publishedAt = date('Y-m-d H:i:s');
        } else {
            $publishedAt = str_replace('T', ' ', $publishedAt);
            if (strlen($publishedAt) === 16) {
                $publishedAt .= ':00';
            }
            if (strtotime($publishedAt) === false) {
                $publishedAt = date('Y-m-d H:i:s');
            }
        }

        $author = $get('author');
        if ($author === '' && $user) {
            $author = $user['displayName'] !== '' ? $user['displayName'] : 'ফোকাস প্রতিবেদক';
        }
        if ($author === '') {
            $author = 'ফোকাস প্রতিবেদক';
        }

        return array(
            'title' => $title,
            'excerpt' => $get('excerpt'),
            'content' => $get('content'),
            'image_alt' => $get('image_alt', $title),
            'category_id' => $categoryId ?: null,
            'tags' => $get('tags'),
            'author' => $author,
            'status' => $status,
            'published_at' => $publishedAt,
            'image_url' => $get('image_url'),
        );
    }

    /** Uploaded file wins; otherwise a pasted URL; else '' (keep existing). */
    private function uploadImage(Request $request, $imageUrl)
    {
        $files = $request->getUploadedFiles();
        if (!empty($files['image']) && $files['image']->getError() === UPLOAD_ERR_OK) {
            $file = $files['image'];
            if ($file->getSize() > Media::MAX_UPLOAD_MB * 1024 * 1024) {
                return '';
            }
            $extMap = array(
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
                'image/gif' => 'gif',
            );
            $mime = $file->getClientMediaType();
            if (!isset($extMap[$mime])) {
                return '';
            }
            $dir = __DIR__ . '/../../public/uploads/' . date('Y') . '/' . date('m');
            if (!is_dir($dir)) {
                mkdir($dir, 0775, true);
            }
            $name = date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.' . $extMap[$mime];
            $file->moveTo($dir . '/' . $name);
            return Media::uploadPath(date('Y') . '/' . date('m') . '/' . $name);
        }

        $imageUrl = Media::normalize(trim((string) $imageUrl));
        if ($imageUrl !== '' && (preg_match('#^https?://#i', $imageUrl) || $imageUrl[0] === '/')) {
            return $imageUrl;
        }
        return '';
    }

    /** Public article id — keeps /article/<id> URLs in the same range as WP ids. */
    private function nextWpId()
    {
        $max = (int) Database::value('SELECT MAX(wp_id) FROM posts');
        return max($max + 1, 401);
    }

    /** Unicode-safe: keeps Bengali letters AND conjunct/vowel marks (\p{M}). */
    private function slugify($title)
    {
        $slug = strtolower(trim((string) $title));
        $slug = preg_replace('/[^\p{L}\p{M}\p{N}]+/u', '-', $slug);
        $slug = trim((string) $slug, '-');
        return $slug !== '' ? $slug : 'post-' . time();
    }
}
