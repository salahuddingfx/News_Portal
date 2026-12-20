<?php use App\Helpers; ?>
<header class="page-head">
  <h1>খবর</h1>
  <a class="btn btn-primary" href="/admin/posts/new">+ নতুন খবর</a>
</header>

<form class="filters" method="get" action="/admin/posts">
  <input type="search" name="q" value="<?= Helpers::e($search) ?>" placeholder="শিরোনাম বা ট্যাগ খুঁজুন…">
  <select name="status">
    <option value="">সব অবস্থা</option>
    <option value="publish" <?= $status === 'publish' ? 'selected' : '' ?>>প্রকাশিত</option>
    <option value="draft" <?= $status === 'draft' ? 'selected' : '' ?>>খসড়া</option>
    <option value="trash" <?= $status === 'trash' ? 'selected' : '' ?>>ট্র্যাশ</option>
  </select>
  <button class="btn" type="submit">ছাঁকুনি</button>
  <?php if ($search || $status): ?><a class="btn btn-ghost" href="/admin/posts">মুছুন</a><?php endif; ?>
</form>

<section class="panel">
  <table class="table">
    <thead>
      <tr>
        <th>শিরোনাম</th>
        <th>ক্যাটাগরি</th>
        <th>অবস্থা</th>
        <th>প্রকাশকাল</th>
        <th></th>
      </tr>
    </thead>
    <tbody>
    <?php if (!$rows): ?>
      <tr><td colspan="5" class="empty">কোনো খবর পাওয়া যায়নি।</td></tr>
    <?php endif; ?>
    <?php foreach ($rows as $row): ?>
      <tr>
        <td class="cell-title">
          <?= Helpers::e($row['title']) ?>
          <span class="muted small"> · ID <?= (int) $row['wp_id'] ?></span>
        </td>
        <td><?= Helpers::e($row['category_name'] ?: '—') ?></td>
        <td><span class="badge badge-<?= Helpers::e($row['status']) ?>"><?= Helpers::e(array('publish' => 'প্রকাশিত', 'draft' => 'খসড়া', 'trash' => 'ট্র্যাশ')[$row['status']] ?? $row['status']) ?></span></td>
        <td class="muted"><?= Helpers::e($row['published_at'] ?: '—') ?></td>
        <td class="cell-actions">
          <a href="/admin/posts/<?= (int) $row['id'] ?>/edit">সম্পাদনা</a>
          <form method="post" action="/admin/posts/<?= (int) $row['id'] ?>/delete" class="inline"
                onsubmit="return confirm('আপনি কি নিশ্চিত?');">
            <?= \App\Admin\View::csrfField() ?>
            <button type="submit" class="link-btn danger"><?= $row['status'] === 'trash' ? 'স্থায়ী মুছুন' : 'ট্র্যাশ' ?></button>
          </form>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
</section>
