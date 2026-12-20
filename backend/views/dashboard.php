<?php use App\Helpers; ?>
<header class="page-head">
  <h1>ড্যাশবোর্ড</h1>
  <a class="btn btn-primary" href="/admin/posts/new">+ নতুন খবর</a>
</header>

<div class="stat-grid">
  <div class="stat"><span class="stat-num"><?= (int) $stats['published'] ?></span><span class="stat-label">প্রকাশিত খবর</span></div>
  <div class="stat"><span class="stat-num"><?= (int) $stats['draft'] ?></span><span class="stat-label">খসড়া</span></div>
  <div class="stat"><span class="stat-num"><?= (int) $stats['trash'] ?></span><span class="stat-label">ট্র্যাশ</span></div>
  <div class="stat"><span class="stat-num"><?= (int) $stats['categories'] ?></span><span class="stat-label">ক্যাটাগরি</span></div>
</div>

<section class="panel">
  <h2>সাম্প্রতিক আপডেট</h2>
  <table class="table">
    <thead>
      <tr><th>শিরোনাম</th><th>অবস্থা</th><th>আপডেট</th><th></th></tr>
    </thead>
    <tbody>
    <?php if (!$recent): ?>
      <tr><td colspan="4" class="empty">এখনো কোনো খবর নেই — <a href="/admin/posts/new">প্রথম খবরটি যোগ করুন</a>।</td></tr>
    <?php endif; ?>
    <?php foreach ($recent as $row): ?>
      <tr>
        <td class="cell-title"><?= Helpers::e($row['title']) ?></td>
        <td><span class="badge badge-<?= Helpers::e($row['status']) ?>"><?= Helpers::e(array('publish' => 'প্রকাশিত', 'draft' => 'খসড়া', 'trash' => 'ট্র্যাশ')[$row['status']] ?? $row['status']) ?></span></td>
        <td class="muted"><?= Helpers::e($row['updated_at']) ?></td>
        <td class="cell-actions"><a href="/admin/posts/<?= (int) $row['id'] ?>/edit">সম্পাদনা</a></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
</section>
