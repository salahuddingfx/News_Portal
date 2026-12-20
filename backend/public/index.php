<?php

declare(strict_types=1);

use App\Admin\CategoryController;
use App\Admin\DashboardController;
use App\Admin\LoginController;
use App\Admin\PostController;
use App\Api;
use App\Auth;
use App\Config;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

Config::load(__DIR__ . '/../.env');

// Allow CORS for the Next.js frontend (Vercel) when it calls the API.
$corsOrigin = Config::get('CORS_ORIGIN', '*');

$app = AppFactory::create();

$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();

$errorMiddleware = $app->addErrorMiddleware(true, true, true);
$displayErrorDetails = (bool) Config::get('APP_DEBUG', true);

// ---------------------------------------------------------------------------
// CORS + JSON helpers for the public API
// ---------------------------------------------------------------------------
$app->add(function (Request $request, $handler) use ($corsOrigin) {
    $response = $handler->handle($request);
    $path = $request->getUri()->getPath();
    if (strpos($path, '/api/') === 0) {
        $response = $response
            ->withHeader('Access-Control-Allow-Origin', $corsOrigin)
            ->withHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
            ->withHeader('Access-Control-Allow-Headers', 'Content-Type')
            ->withHeader('Cache-Control', 'public, max-age=60');
    }
    return $response;
});

// Preflight
$app->options('/api/{path:.*}', function (Request $request, Response $response) {
    return $response->withStatus(204);
});

// CSRF check on every admin POST (session token issued by the GET that renders the form).
$app->add(function (Request $request, $handler) {
    if ($request->getMethod() === 'POST' && strpos($request->getUri()->getPath(), '/admin') === 0) {
        \App\Auth::start();
        $body = (array) $request->getParsedBody();
        $token = isset($body['csrf']) ? (string) $body['csrf'] : '';
        if (!\App\Auth::csrfValid($token)) {
            $response = new \Slim\Psr7\Response(403);
            $response->getBody()->write('CSRF token mismatch — page refresh করে আবার চেষ্টা করুন।');
            return $response->withHeader('Content-Type', 'text/plain; charset=utf-8');
        }
    }
    return $handler->handle($request);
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
        return json_response($response, array('message' => 'Post not found'), 404);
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

$app->get('/api/health', function (Request $request, Response $response) {
    try {
        \App\Database::value('SELECT 1');
        $db = 'ok';
    } catch (\Throwable $e) {
        $db = 'error';
    }
    return json_response($response, array('status' => 'ok', 'db' => $db));
});

// ---------------------------------------------------------------------------
// Admin panel
// ---------------------------------------------------------------------------
$app->get('/admin/login', array(LoginController::class, 'show'));
$app->post('/admin/login', array(LoginController::class, 'login'));
$app->post('/admin/logout', array(LoginController::class, 'logout'));

$app->get('/admin', array(DashboardController::class, 'index'));
$app->get('/admin/', array(DashboardController::class, 'index'));

$app->get('/admin/posts', array(PostController::class, 'index'));
$app->get('/admin/posts/new', array(PostController::class, 'create'));
$app->post('/admin/posts', array(PostController::class, 'store'));
$app->get('/admin/posts/{id:\d+}/edit', array(PostController::class, 'edit'));
$app->post('/admin/posts/{id:\d+}', array(PostController::class, 'update'));
$app->post('/admin/posts/{id:\d+}/delete', array(PostController::class, 'delete'));

$app->get('/admin/categories', array(CategoryController::class, 'index'));
$app->post('/admin/categories', array(CategoryController::class, 'store'));
$app->post('/admin/categories/{id:\d+}', array(CategoryController::class, 'update'));
$app->post('/admin/categories/{id:\d+}/delete', array(CategoryController::class, 'delete'));

// Default: admin panel at root
$app->get('/', function (Request $request, Response $response) {
    \App\Helpers::redirect('/admin');
});

$app->run();

// ---------------------------------------------------------------------------

function json_response(Response $response, $data, int $status = 200): Response
{
    $response->getBody()->write((string) json_encode($data, JSON_UNESCAPED_UNICODE));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}
