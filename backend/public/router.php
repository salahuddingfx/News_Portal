<?php
// Router for `php -S 127.0.0.1:8080 -t public public/router.php`
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = __DIR__ . $path;

// Real files (assets, uploads) — let the built-in server serve them.
if ($path !== '/' && is_file($file)) {
    return false;
}

// Everything else (incl. / and old /admin paths) goes through Slim, which
// redirects to the admin panel's own subdomain (ADMIN_URL).
require __DIR__ . '/index.php';
