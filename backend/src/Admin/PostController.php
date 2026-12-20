<?php

namespace App\Admin;

use App\Auth;
use App\Database;
use App\Helpers;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class PostController
{
    public function index(Request $request, Response $response): Response
    {
        $this->guard();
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
            $where[] = '(p.title LIKE ? OR p.tags LIKE ?)';
            $args[] = '%' . $search . '%';
            $args[] = '%' . $search . '%';
        }
        $whereSql = implode(' AND ', $where);

        $rows = Database::all(
            "SELECT p.id, p.wp_id, p.title, p.status, p.image, p.published_at, p.updated_at, c.name AS category_name
             FROM posts p LEFT JOIN categories c ON c.id = p.category_id
             WHERE $whereSql
             ORDER BY p.published_at DESC, p.id DESC
             LIMIT 200",
            $args
        );

        View::render('posts/index', array(
            'rows' => $rows,
            'status' => $status,
            'search' => $search,
            'flash' => Helpers::pullFlash(),
            'active' => 'posts',
            'user' => Auth::user(),
        ));
        return $response;
    }

    public function create(Request $request, Response $response): Response
    {
        $this->guard();
        View::render('posts/form', array(
            'post' => null,
            'categories' => $this->categories(),
            'flash' => Helpers::pullFlash(),
            'active' => 'posts',
            'user' => Auth::user(),
        ));
        return $response;
    }

    public function store(Request $request, Response $response): Response
    {
        $this->guard();
        $data = $this->validated($request);
        if (isset($data['_error'])) {
            Helpers::flash('error', $data['_error']);
            Helpers::redirect('/admin/posts/new');
        }

        $image = $this->uploadImage($request, $data['image_url']);
        $wpId = $this->nextWpId();

        Database::query(
            'INSERT INTO posts (wp_id, title, slug, excerpt, content, image, image_alt, category_id, tags, author, status, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            array(
                $wpId,
                $data['title'],
                $this->slugify($data['title']),
                $data['excerpt'],
                $data['content'],
                $image,
                $data['image_alt'],
                $data['category_id'],
                $data['tags'],
                $data['author'],
                $data['status'],
                $data['published_at'],
            )
        );

        Helpers::flash('success', 'খবর সংরক্ষিত হয়েছে।');
        Helpers::redirect('/admin/posts');
    }

    public function edit(Request $request, Response $response, $args): Response
    {
        $this->guard();
        $post = Database::one('SELECT * FROM posts WHERE id = ?', array((int) $args['id']));
        if (!$post) {
            Helpers::flash('error', 'খবর পাওয়া যায়নি।');
            Helpers::redirect('/admin/posts');
        }

        View::render('posts/form', array(
            'post' => $post,
            'categories' => $this->categories(),
            'flash' => Helpers::pullFlash(),
            'active' => 'posts',
            'user' => Auth::user(),
        ));
        return $response;
    }

    public function update(Request $request, Response $response, $args): Response
    {
        $this->guard();
        $post = Database::one('SELECT * FROM posts WHERE id = ?', array((int) $args['id']));
        if (!$post) {
            Helpers::flash('error', 'খবর পাওয়া যায়নি।');
            Helpers::redirect('/admin/posts');
        }

        $data = $this->validated($request);
        if (isset($data['_error'])) {
            Helpers::flash('error', $data['_error']);
            Helpers::redirect('/admin/posts/' . (int) $args['id'] . '/edit');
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
                $data['content'],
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

        Helpers::flash('success', 'খবর আপডেট হয়েছে।');
        Helpers::redirect('/admin/posts');
    }

    public function delete(Request $request, Response $response, $args): Response
    {
        $this->guard();
        $post = Database::one('SELECT status FROM posts WHERE id = ?', array((int) $args['id']));
        if ($post && $post['status'] !== 'trash') {
            // First delete = move to trash; delete again = permanent.
            Database::query("UPDATE posts SET status = 'trash' WHERE id = ?", array((int) $args['id']));
            Helpers::flash('success', 'খবর ট্র্যাশে পাঠানো হয়েছে। স্থায়ীভাবে মুছতে আবার ডিলিট চাপুন।');
        } else {
            Database::query('DELETE FROM posts WHERE id = ?', array((int) $args['id']));
            Helpers::flash('success', 'খবর স্থায়ীভাবে মুছে ফেলা হয়েছে।');
        }
        Helpers::redirect('/admin/posts');
    }

    /* ------------------------------ helpers ------------------------------ */

    private function guard()
    {
        if (!Auth::check()) {
            Helpers::redirect('/admin/login');
        }
    }

    private function categories()
    {
        return Database::all('SELECT id, name FROM categories ORDER BY name ASC');
    }

    private function validated(Request $request)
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
        if ($author === '') {
            $user = Auth::user();
            $author = $user && $user['display_name'] !== '' ? $user['display_name'] : 'ফোকাস প্রতিবেদক';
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

    /** Uploaded file wins; otherwise a pasted URL is used; else empty. */
    private function uploadImage(Request $request, $imageUrl)
    {
        $files = $request->getUploadedFiles();
        if (!empty($files['image']) && $files['image']->getError() === UPLOAD_ERR_OK) {
            $file = $files['image'];
            $mime = $file->getClientMediaType();
            $extMap = array(
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
                'image/gif' => 'gif',
            );
            if (!isset($extMap[$mime])) {
                Helpers::flash('error', 'শুধু JPG/PNG/WebP/GIF ছবি আপলোড করা যাবে।');
                return '';
            }
            $dir = __DIR__ . '/../../public/uploads/' . date('Y') . '/' . date('m');
            if (!is_dir($dir)) {
                mkdir($dir, 0775, true);
            }
            $name = date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.' . $extMap[$mime];
            $file->moveTo($dir . '/' . $name);
            return rtrim((string) \App\Config::get('APP_BASE_URL', ''), '/') . '/uploads/' . date('Y') . '/' . date('m') . '/' . $name;
        }

        $imageUrl = trim((string) $imageUrl);
        if ($imageUrl !== '' && preg_match('#^https?://#i', $imageUrl)) {
            return $imageUrl;
        }
        return '';
    }

    /** Public article id — keeps /article/<id> URLs in the same range as WP ids. */
    private function nextWpId()
    {
        $max = (int) Database::value('SELECT MAX(wp_id) FROM posts');
        $wpMax = 400; // WP site ids are below this today
        return max($max + 1, $wpMax + 1);
    }

    private function slugify($title)
    {
        $slug = strtolower(trim((string) $title));
        $slug = preg_replace('/[^\p{L}\p{N}]+/u', '-', $slug);
        $slug = trim((string) $slug, '-');
        return $slug !== '' ? $slug : 'post-' . time();
    }
}
