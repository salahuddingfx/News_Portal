<?php
use App\Admin\View;
use App\Helpers;
?>
<section class="login-card">
  <div class="login-brand">
    <span class="brand-mark">ফোকাস কক্সবাজার</span>
    <span class="brand-sub">কন্টেন্ট ম্যানেজমেন্ট</span>
  </div>
  <?php if (!empty($flash)): ?>
    <div class="flash flash-<?= Helpers::e($flash['type']) ?>"><?= Helpers::e($flash['message']) ?></div>
  <?php endif; ?>
  <form method="post" action="/admin/login" class="stack">
    <?= View::csrfField() ?>
    <label>
      ইউজারনেম
      <input type="text" name="username" autocomplete="username" required autofocus>
    </label>
    <label>
      পাসওয়ার্ড
      <input type="password" name="password" autocomplete="current-password" required>
    </label>
    <button type="submit" class="btn btn-primary btn-block">লগইন</button>
  </form>
</section>
