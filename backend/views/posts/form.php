<?php
use App\Admin\View;
use App\Helpers;

$isEdit = !empty($post);
$action = $isEdit ? '/admin/posts/' . (int) $post['id'] : '/admin/posts';
$val = function ($key, $default = '') use ($post) {
    return $post && isset($post[$key]) && $post[$key] !== null ? $post[$key] : $default;
};
?>
<header class="page-head">
  <h1><?= $isEdit ? 'খবর সম্পাদনা' : 'নতুন খবর' ?></h1>
  <a class="btn btn-ghost" href="/admin/posts">← তালিকা</a>
</header>

<form method="post" action="<?= Helpers::e($action) ?>" class="panel form-grid" enctype="multipart/form-data">
  <?= View::csrfField() ?>

  <label class="span-2">
    শিরোনাম *
    <input type="text" name="title" value="<?= Helpers::e($val('title')) ?>" required>
  </label>

  <label>
    ক্যাটাগরি
    <select name="category_id">
      <option value="">— নির্বাচন করুন —</option>
      <?php foreach ($categories as $cat): ?>
        <option value="<?= (int) $cat['id'] ?>" <?= (int) $val('category_id') === (int) $cat['id'] ? 'selected' : '' ?>>
          <?= Helpers::e($cat['name']) ?>
        </option>
      <?php endforeach; ?>
    </select>
  </label>

  <label>
    অবস্থা
    <select name="status">
      <option value="publish" <?= $val('status', 'publish') === 'publish' ? 'selected' : '' ?>>প্রকাশিত</option>
      <option value="draft" <?= $val('status') === 'draft' ? 'selected' : '' ?>>খসড়া</option>
      <option value="trash" <?= $val('status') === 'trash' ? 'selected' : '' ?>>ট্র্যাশ</option>
    </select>
  </label>

  <label class="span-2">
    সংক্ষিপ্ত বিবরণ (এক্সার্পট)
    <textarea name="excerpt" rows="2"><?= Helpers::e($val('excerpt')) ?></textarea>
  </label>

  <label class="span-2">
    খবরের পূর্ণ লেখা * <span class="muted small">— HTML চলবে (p, img, strong, a ইত্যাদি)</span>
    <textarea name="content" rows="16" class="mono"><?= Helpers::e($val('content')) ?></textarea>
  </label>

  <label>
    ছবি আপলোড
    <input type="file" name="image" accept="image/*">
  </label>
  <label>
    অথবা ছবির URL <span class="muted small">(আপলোড না থাকলে)</span>
    <input type="url" name="image_url" value="<?= Helpers::e(preg_match('#^https?://#', (string) $val('image')) ? $val('image') : '') ?>" placeholder="https://…">
  </label>

  <?php if ($isEdit && $val('image')): ?>
    <div class="span-2 thumb-preview">
      <img src="<?= Helpers::e($val('image')) ?>" alt="" loading="lazy">
      <span class="muted small"><?= Helpers::e($val('image')) ?></span>
    </div>
  <?php endif; ?>

  <label class="span-2">
    ছবির alt টেক্সট
    <input type="text" name="image_alt" value="<?= Helpers::e($val('image_alt')) ?>">
  </label>

  <label>
    লেখক
    <input type="text" name="author" value="<?= Helpers::e($val('author')) ?>" placeholder="ফোকাস প্রতিবেদক">
  </label>

  <label>
    প্রকাশের সময়
    <input type="datetime-local" name="published_at"
           value="<?= Helpers::e($val('published_at') ? date('Y-m-d\TH:i', strtotime($val('published_at'))) : '') ?>">
  </label>

  <label class="span-2">
    ট্যাগ <span class="muted small">— কমা দিয়ে আলাদা করুন</span>
    <input type="text" name="tags" value="<?= Helpers::e($val('tags')) ?>" placeholder="কক্সবাজার, পর্যটন">
  </label>

  <div class="form-actions span-2">
    <button type="submit" class="btn btn-primary"><?= $isEdit ? 'আপডেট করুন' : 'সংরক্ষণ করুন' ?></button>
    <a class="btn btn-ghost" href="/admin/posts">বাতিল</a>
  </div>
</form>
