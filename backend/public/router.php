<?php
// Router for `php -S 127.0.0.1:8080 -t public public/router.php`
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = __DIR__ . $path;

// Real files (assets, uploads) — let the built-in server serve them.
if ($path !== '/' && is_file($file)) {
    return false;
}

$shell = __DIR__ . '/admin/index.html';

// React admin SPA: /admin, /admin/ and any deep link (hash routing).
// Assets use the absolute base /admin/, so the shell works at any path.
if ($path !== '/' && preg_match('#^/admin(?:/|$)#', $path) && is_file($shell)) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($shell);
    return true;
}

require __DIR__ . '/index.php';
