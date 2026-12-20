<?php
use App\Admin\View;
use App\Helpers;
?>
<header class="page-head">
  <h1>ক্যাটাগরি</h1>
</header>

<div class="two-col">
  <section class="panel">
    <h2>তালিকা</h2>
    <table class="table">
      <thead><tr><th>নাম</th><th>স্লাগ</th><th>খবর</th><th></th></tr></thead>
      <tbody>
      <?php if (!$rows): ?>
        <tr><td colspan="4" class="empty">কোনো ক্যাটাগরি নেই।</td></tr>
      <?php endif; ?>
      <?php foreach ($rows as $row): ?>
        <tr>
          <td><?= Helpers::e($row['name']) ?></td>
          <td class="muted mono small"><?= Helpers::e($row['slug']) ?></td>
          <td><?= (int) $row['post_count'] ?></td>
          <td class="cell-actions">
            <details class="inline-details">
              <summary>সম্পাদনা</summary>
              <form method="post" action="/admin/categories/<?= (int) $row['id'] ?>" class="stack boxed">
                <?= View::csrfField() ?>
                <input type="text" name="name" value="<?= Helpers::e($row['name']) ?>" required>
                <input type="text" name="meta_title" value="<?= Helpers::e($row['meta_title']) ?>" placeholder="মেটা টাইটেল">
                <textarea name="meta_description" rows="2" placeholder="মেটা বর্ণনা"><?= Helpers::e($row['meta_description']) ?></textarea>
                <button class="btn btn-primary" type="submit">সংরক্ষণ</button>
              </form>
            </details>
            <form method="post" action="/admin/categories/<?= (int) $row['id'] ?>/delete" class="inline"
                  onsubmit="return confirm('ক্যাটাগরি মুছে ফেলবেন?');">
              <?= View::csrfField() ?>
              <button type="submit" class="link-btn danger">মুছুন</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </section>

  <section class="panel">
    <h2>নতুন ক্যাটাগরি</h2>
    <form method="post" action="/admin/categories" class="stack">
      <?= View::csrfField() ?>
      <label>নাম * <input type="text" name="name" required placeholder="যেমন: কক্সবাজার"></label>
      <label>মেটা টাইটেল <input type="text" name="meta_title"></label>
      <label>মেটা বর্ণনা <textarea name="meta_description" rows="3"></textarea></label>
      <button class="btn btn-primary" type="submit">যোগ করুন</button>
    </form>
  </section>
</div>
