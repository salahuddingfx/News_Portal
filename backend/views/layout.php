<?php
use App\Admin\View;
use App\Helpers;
?>
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= Helpers::e(isset($title) ? $title . ' — ' : '') ?>ফোকাস অ্যাডমিন</title>
<link rel="stylesheet" href="/admin.css">
</head>
<body>
<div class="admin-shell">
  <aside class="sidebar">
    <div class="brand">
      <span class="brand-mark">ফোকাস</span>
      <span class="brand-sub">কক্সবাজার অ্যাডমিন</span>
    </div>
    <nav>
      <a href="/admin" class="<?= ($active ?? '') === 'dashboard' ? 'on' : '' ?>">ড্যাশবোর্ড</a>
      <a href="/admin/posts" class="<?= ($active ?? '') === 'posts' ? 'on' : '' ?>">খবর</a>
      <a href="/admin/posts/new" class="<?= ($active ?? '') === 'posts' && ($_SERVER['REQUEST_URI'] ?? '') === '/admin/posts/new' ? 'on' : '' ?>">নতুন খবর</a>
      <a href="/admin/categories" class="<?= ($active ?? '') === 'categories' ? 'on' : '' ?>">ক্যাটাগরি</a>
      <a href="/" target="_blank" rel="noopener">সাইট দেখুন ↗</a>
    </nav>
    <div class="sidebar-foot">
      <?php if (!empty($user)): ?>
        <span class="who"><?= Helpers::e($user['display_name'] ?: $user['username']) ?></span>
        <form method="post" action="/admin/logout">
          <?= View::csrfField() ?>
          <button type="submit" class="link-btn">লগআউট</button>
        </form>
      <?php endif; ?>
    </div>
  </aside>

  <main class="main">
    <?php if (!empty($flash)): ?>
      <div class="flash flash-<?= Helpers::e($flash['type']) ?>"><?= Helpers::e($flash['message']) ?></div>
    <?php endif; ?>
    <?= $content ?>
  </main>
</div>
</body>
</html>
