<?php

declare(strict_types=1);

use App\Admin\AnalyticsController;
use App\Admin\ApplicationController;
use App\Admin\AuthController;
use App\Admin\CategoryController;
use App\Admin\ContactController;
use App\Admin\DashboardController;
use App\Admin\NewsletterController;
use App\Admin\PostController;
use App\Admin\RoleController;
use App\Admin\SettingsController;
use App\Admin\UploadController;
use App\Admin\UserController;
use App\Admin\VisitController;
use App\Api;
use App\Auth;
use App\Config;
use App\Career;
use App\Contact;
use App\Events;
use App\Newsletter;
use App\RateLimit;
use App\Settings;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

Config::load(__DIR__ . '/../.env');

$app = AppFactory::create();

$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();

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
$app->add(function (Request $request, $handler) {
    $path = $request->getUri()->getPath();
    if (strpos($path, '/api/') !== 0) {
        return $handler->handle($request);
    }
    // Single origin per response; echo the request Origin when it is allowlisted.
    $corsOrigin = Config::corsOrigin($request->getHeaderLine('Origin'));

    if ($request->getMethod() === 'OPTIONS') {
        return (new \Slim\Psr7\Response(204))
            ->withHeader('Access-Control-Allow-Origin', $corsOrigin)
            ->withHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cache-Control, Last-Event-ID')
            ->withHeader('Vary', 'Origin');
    }

    // Admin API rate limit per IP (generous; stops floods of cheap requests).
    // Public content endpoints are cached by Next.js on the server side, and
    // contact/visits have their own per-visitor limits below. SSE streams are
    // excluded — they are long-lived and already bounded.
    if (strpos($path, '/api/admin') === 0 && strpos($path, '/api/admin/events') !== 0) {
        if (!RateLimit::hit('api:' . RateLimit::ip($request), 600, 60)) {
            $limited = new \Slim\Psr7\Response(429);
            $limited->getBody()->write((string) json_encode(array('error' => 'অনেক বেশি অনুরোধ — একটু পরে চেষ্টা করুন।'), JSON_UNESCAPED_UNICODE));
            return $limited
                ->withHeader('Content-Type', 'application/json; charset=utf-8')
                ->withHeader('Retry-After', '60')
                ->withHeader('Access-Control-Allow-Origin', $corsOrigin)
                ->withHeader('Vary', 'Origin');
        }
    }

    $response = $handler->handle($request);
    $cache = (strpos($path, '/api/admin') === 0 || $path === '/api/health') ? 'no-store' : 'public, max-age=60';
    return $response
        ->withHeader('Access-Control-Allow-Origin', $corsOrigin)
        ->withHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cache-Control, Last-Event-ID')
        ->withHeader('Vary', 'Origin')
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

// Public contact form (called by the Next.js /api/contact proxy).
$app->post('/api/contact', function (Request $request, Response $response) {
    $body = $request->getParsedBody();
    $result = Contact::submit($request, is_array($body) ? $body : array());
    if (isset($result['error'])) {
        return json_response($response, array('error' => $result['error']), isset($result['status']) ? (int) $result['status'] : 422);
    }
    return json_response($response, array('ok' => true), 201);
});

// Public newsletter subscription + 1-click unsubscribe.
$app->post('/api/newsletter/subscribe', function (Request $request, Response $response) {
    $body = $request->getParsedBody();
    $result = Newsletter::subscribe($request, is_array($body) ? $body : array());
    if (isset($result['error'])) {
        return json_response($response, array('error' => $result['error']), isset($result['status']) ? (int) $result['status'] : 422);
    }
    return json_response($response, $result, 201);
});

$app->get('/api/newsletter/unsubscribe', function (Request $request, Response $response) {
    $params = $request->getQueryParams();
    $ok = Newsletter::unsubscribe(isset($params['token']) ? $params['token'] : '');
    $response->getBody()->write(Newsletter::unsubscribeHtml($ok));
    return $response->withHeader('Content-Type', 'text/html; charset=utf-8')->withStatus($ok ? 200 : 400);
});

// Career job application (called by the Next.js /api/career/apply proxy) —
// accepts multipart/form-data with a PDF CV.
$app->post('/api/career/apply', function (Request $request, Response $response) {
    $body = $request->getParsedBody();
    $result = Career::submit(
        $request,
        is_array($body) ? $body : array(),
        $request->getUploadedFiles()
    );
    if (isset($result['error'])) {
        return json_response($response, array('error' => $result['error']), isset($result['status']) ? (int) $result['status'] : 422);
    }
    return json_response($response, array('ok' => true), 201);
});

// Visitor tracking — called server-to-server by the Next.js /api/track route.
$app->post('/api/visits', array(VisitController::class, 'store'));

// Live updates (Server-Sent Events). The public stream carries post/category/
// settings events so the website can refresh itself event-wise.
$app->get('/api/events', function (Request $request) {
    Events::stream($request, false);
});

$app->get('/api/health', function (Request $request, Response $response) {
    $data = \App\Health::data();
    $params = $request->getQueryParams();
    $wantsJson = (isset($params['format']) && strtolower((string) $params['format']) === 'json')
        || stripos((string) $request->getHeaderLine('Accept'), 'text/html') === false;
    if ($wantsJson) {
        return json_response($response, \App\Health::payload($data), $data['ok'] ? 200 : 503);
    }
    $response->getBody()->write(\App\Health::html($data));
    return $response->withHeader('Content-Type', 'text/html; charset=utf-8')->withStatus($data['ok'] ? 200 : 503);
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
$app->post('/api/admin/posts/{id:\d+}/restore', array(PostController::class, 'restore'));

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

// Contact-form inbox.
$app->get('/api/admin/contact-messages', array(ContactController::class, 'index'));
$app->post('/api/admin/contact-messages/{id:\d+}', array(ContactController::class, 'update'));
$app->post('/api/admin/contact-messages/{id:\d+}/delete', array(ContactController::class, 'delete'));

// Career job applications inbox (PDF CVs stay outside the web root).
$app->get('/api/admin/applications', array(ApplicationController::class, 'index'));
$app->post('/api/admin/applications/{id:\d+}', array(ApplicationController::class, 'update'));
$app->get('/api/admin/applications/{id:\d+}/cv', array(ApplicationController::class, 'downloadCv'));
$app->post('/api/admin/applications/{id:\d+}/delete', array(ApplicationController::class, 'delete'));

// Newsletter subscribers + news update broadcast.
$app->get('/api/admin/newsletter', array(NewsletterController::class, 'index'));
$app->post('/api/admin/newsletter/send', array(NewsletterController::class, 'send'));
$app->post('/api/admin/newsletter/{id:\d+}/delete', array(NewsletterController::class, 'delete'));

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

// Error handler must be added last so it is outermost and also catches errors
// thrown by the auth/CORS middleware. Stack traces are only shown when
// APP_DEBUG=1 (production keeps the default: generic JSON error, logged only).
$debug = (bool) Config::get('APP_DEBUG', false);
$errorMiddleware = $app->addErrorMiddleware($debug, true, $debug);
$errorMiddleware->setDefaultErrorHandler(function (
    \Psr\Http\Message\ServerRequestInterface $request,
    \Throwable $exception
) use ($debug) {
    $path = $request->getUri()->getPath();
    $isApi = strpos($path, '/api/') === 0;
    $status = $exception instanceof \Slim\Exception\HttpNotFoundException ? 404 : 500;
    $payload = array('error' => $status === 404 ? 'Not found' : 'সার্ভারে সমস্যা হয়েছে — একটু পরে চেষ্টা করুন।');
    if ($debug) {
        $payload['detail'] = $exception->getMessage();
    }
    $response = new \Slim\Psr7\Response($status);
    if ($isApi) {
        $response->getBody()->write((string) json_encode($payload, JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    $response->getBody()->write((string) ($status === 404 ? 'Not found' : 'Server error'));
    return $response->withHeader('Content-Type', 'text/plain; charset=utf-8');
});

$app->run();

// ---------------------------------------------------------------------------

function json_response(Response $response, $data, int $status = 200): Response
{
    $response->getBody()->write((string) json_encode($data, JSON_UNESCAPED_UNICODE));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}
