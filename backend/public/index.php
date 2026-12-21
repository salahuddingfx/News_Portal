<?php

declare(strict_types=1);

use App\Admin\AnalyticsController;
use App\Admin\AuthController;
use App\Admin\CategoryController;
use App\Admin\DashboardController;
use App\Admin\PostController;
use App\Admin\RoleController;
use App\Admin\SettingsController;
use App\Admin\UploadController;
use App\Admin\UserController;
use App\Admin\VisitController;
use App\Api;
use App\Auth;
use App\Config;
use App\Events;
use App\Settings;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

Config::load(__DIR__ . '/../.env');

// CORS for the admin SPA when it is served from another origin.
$corsOrigin = Config::get('CORS_ORIGIN', '*');

$app = AppFactory::create();

$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();
$app->addErrorMiddleware(true, true, true);

// ---------------------------------------------------------------------------
// Admin auth guard: every /api/admin/* route except the public auth endpoints
// (login, forgot-password, reset-password) needs a valid Bearer token. The
// resolved user is attached as an attribute.
// (CORS is added AFTER this guard so it becomes the outermost middleware —
// preflights are answered before auth, and 401/404 responses still get the
// CORS headers.)
// ---------------------------------------------------------------------------
$app->add(function (Request $request, $handler) {
    $path = $request->getUri()->getPath();
    $publicAdminPaths = array('/api/admin/login', '/api/admin/forgot-password', '/api/admin/reset-password');
    if (strpos($path, '/api/admin') === 0 && !in_array($path, $publicAdminPaths, true)) {
        $user = Auth::user($request);
        if (!$user) {
            $response = new \Slim\Psr7\Response(401);
            $response->getBody()->write(json_encode(array('error' => 'অনুমোদন ব্যর্থ — আবার লগইন করুন।'), JSON_UNESCAPED_UNICODE));
            return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
        }
        $request = $request->withAttribute('adminUser', $user);
    }
    return $handler->handle($request);
});

// ---------------------------------------------------------------------------
// CORS for the admin SPA (other origin). Outermost: every /api OPTIONS
// preflight is answered here (a preflight never carries a token, and unknown
// paths must fall through to routing as 404, not 405), and all other API
// responses get the headers — including 401/404.
// ---------------------------------------------------------------------------
$app->add(function (Request $request, $handler) use ($corsOrigin) {
    $path = $request->getUri()->getPath();
    if (strpos($path, '/api/') !== 0) {
        return $handler->handle($request);
    }

    if ($request->getMethod() === 'OPTIONS') {
        return (new \Slim\Psr7\Response(204))
            ->withHeader('Access-Control-Allow-Origin', $corsOrigin)
            ->withHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    $response = $handler->handle($request);
    $cache = strpos($path, '/api/admin') === 0 ? 'no-store' : 'public, max-age=60';
    return $response
        ->withHeader('Access-Control-Allow-Origin', $corsOrigin)
        ->withHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        ->withHeader('Cache-Control', $cache);
});

// ---------------------------------------------------------------------------
// Public API (consumed by src/lib/wp.ts when CMS_API_URL is set)
// ---------------------------------------------------------------------------
$app->get('/api/posts', function (Request $request, Response $response) {
    return json_response($response, Api::posts($request->getQueryParams()));
});

$app->get('/api/posts/{id:\d+}', function (Request $request, Response $response, $args) {
    $post = Api::post((int) $args['id']);
    if (!$post) {
        return json_response($response, array('error' => 'Post not found'), 404);
    }
    return json_response($response, $post);
});

$app->get('/api/categories', function (Request $request, Response $response) {
    return json_response($response, Api::categories());
});

$app->get('/api/headlines', function (Request $request, Response $response) {
    $params = $request->getQueryParams();
    return json_response($response, Api::headlines(isset($params['limit']) ? $params['limit'] : 5));
});

// Visitor tracking — called server-to-server by the Next.js /api/track route.
$app->post('/api/visits', array(VisitController::class, 'store'));

// Live updates (Server-Sent Events). The public stream carries post/category/
// settings events so the website can refresh itself event-wise.
$app->get('/api/events', function (Request $request) {
    Events::stream($request, false);
});

$app->get('/api/health', function (Request $request, Response $response) {
    try {
        \App\Database::value('SELECT 1');
        $db = 'ok';
    } catch (\Throwable $e) {
        $db = 'error';
    }
    return json_response($response, array('status' => 'ok', 'db' => $db));
});

// Site settings consumed by the Next.js site (brand, nav, team, contact,
// videos, ads …). Missing keys simply fall back to the frontend's static data.
$app->get('/api/settings', function (Request $request, Response $response) {
    return json_response($response, Settings::all());
});

// ---------------------------------------------------------------------------
// Admin JSON API (React SPA at /admin/)
// ---------------------------------------------------------------------------
$app->post('/api/admin/login', array(AuthController::class, 'login'));
$app->post('/api/admin/forgot-password', array(AuthController::class, 'forgotPassword'));
$app->post('/api/admin/reset-password', array(AuthController::class, 'resetPassword'));
$app->post('/api/admin/logout', array(AuthController::class, 'logout'));
$app->get('/api/admin/me', array(AuthController::class, 'me'));
$app->post('/api/admin/profile', array(AuthController::class, 'updateProfile'));

$app->get('/api/admin/stats', array(DashboardController::class, 'stats'));
$app->get('/api/admin/analytics', array(AnalyticsController::class, 'index'));

// Authenticated SSE stream (filtered by the user's permissions). EventSource
// cannot send headers, so the admin client reads it with fetch() + Bearer.
$app->get('/api/admin/events', function (Request $request) {
    Events::stream($request, true);
});

$app->get('/api/admin/posts', array(PostController::class, 'index'));
$app->get('/api/admin/posts/{id:\d+}', array(PostController::class, 'show'));
$app->post('/api/admin/posts', array(PostController::class, 'store'));
$app->post('/api/admin/posts/{id:\d+}', array(PostController::class, 'update'));
$app->post('/api/admin/posts/{id:\d+}/delete', array(PostController::class, 'delete'));

$app->get('/api/admin/categories', array(CategoryController::class, 'index'));
$app->post('/api/admin/categories', array(CategoryController::class, 'store'));
$app->post('/api/admin/categories/{id:\d+}', array(CategoryController::class, 'update'));
$app->post('/api/admin/categories/{id:\d+}/delete', array(CategoryController::class, 'delete'));

$app->get('/api/admin/settings', array(SettingsController::class, 'index'));
$app->post('/api/admin/settings', array(SettingsController::class, 'update'));
$app->post('/api/admin/upload', array(UploadController::class, 'store'));

// User manager + RBAC roles/permissions (see App\Rbac for the permission keys).
$app->get('/api/admin/users', array(UserController::class, 'index'));
$app->post('/api/admin/users', array(UserController::class, 'store'));
$app->post('/api/admin/users/{id:\d+}', array(UserController::class, 'update'));
$app->post('/api/admin/users/{id:\d+}/delete', array(UserController::class, 'delete'));

$app->get('/api/admin/roles', array(RoleController::class, 'index'));
$app->post('/api/admin/roles', array(RoleController::class, 'store'));
$app->post('/api/admin/roles/{id:\d+}', array(RoleController::class, 'update'));
$app->post('/api/admin/roles/{id:\d+}/delete', array(RoleController::class, 'delete'));

// The admin panel lives on its own subdomain (ADMIN_URL). Old same-origin
// paths ("/" and "/admin/...") redirect there instead of serving the SPA.
$adminUrl = (string) Config::get('ADMIN_URL', 'https://admin.focuscoxsbazar.com/');

$app->get('/', function (Request $request, Response $response) use ($adminUrl) {
    \App\Helpers::redirect($adminUrl);
});

$app->get('/admin[/{path:.*}]', function (Request $request, Response $response) use ($adminUrl) {
    \App\Helpers::redirect($adminUrl);
});

$app->run();

// ---------------------------------------------------------------------------

function json_response(Response $response, $data, int $status = 200): Response
{
    $response->getBody()->write((string) json_encode($data, JSON_UNESCAPED_UNICODE));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}
