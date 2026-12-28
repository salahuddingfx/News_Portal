<?php

namespace App\Admin;

use App\Config;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * POST /api/admin/upload — generic image upload for the React admin
 * (logos, team photos, ad creatives, user avatars). Returns the root-relative
 * `/uploads/…` URL.
 */
class UploadController
{
    public function store(Request $request, Response $response): Response
    {
        // Used by the post form, settings (logos/photos/ads), user manager
        // and profile photo uploads.
        if (($deny = Rbac::deny($request, $response, array(
            'posts.create', 'posts.edit', 'settings.manage', 'users.manage',
        ))) !== null) {
            return $deny;
        }
        $files = $request->getUploadedFiles();
        if (empty($files['file'])) {
            return json_response($response, array('error' => 'ছবি আপলোড করা যায়নি।'), 422);
        }
        $file = $files['file'];
        $uploadError = $file->getError();
        if ($uploadError === UPLOAD_ERR_INI_SIZE || $uploadError === UPLOAD_ERR_FORM_SIZE) {
            return json_response($response, array('error' => 'ফাইলটি সার্ভারের সর্বোচ্চ সীমার চেয়ে বড়।'), 422);
        }
        if ($uploadError !== UPLOAD_ERR_OK) {
            return json_response($response, array('error' => 'ছবি আপলোড করা যায়নি।'), 422);
        }
        if ($file->getSize() > \App\Media::MAX_UPLOAD_MB * 1024 * 1024) {
            return json_response(
                $response,
                array('error' => 'ছবির আকার সর্বোচ্চ ' . \App\Media::MAX_UPLOAD_MB . ' MB হতে পারবে।'),
                422
            );
        }
        $extMap = array(
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            'image/svg+xml' => 'svg',
        );
        $mime = $file->getClientMediaType();
        if (!isset($extMap[$mime])) {
            return json_response($response, array('error' => 'শুধু JPG, PNG, WEBP, GIF বা SVG আপলোড করুন।'), 422);
        }

        $dir = __DIR__ . '/../../public/uploads/' . date('Y') . '/' . date('m');
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $name = date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.' . $extMap[$mime];
        $target = $dir . '/' . $name;
        $file->moveTo($target);

        // Reject files that are not real images (client-sent MIME is not trusted).
        if ($mime !== 'image/svg+xml' && @getimagesize($target) === false) {
            @unlink($target);
            return json_response($response, array('error' => 'ফাইলটি একটি বৈধ ছবি নয়।'), 422);
        }

        // SVG is XML and can carry scripts: reject risky markup instead of
        // trusting admin uploads. (Raster images were validated above.)
        if ($mime === 'image/svg+xml') {
            $svg = (string) @file_get_contents($target);
            if (strlen($svg) > 1024 * 1024) {
                @unlink($target);
                return json_response($response, array('error' => 'SVG ফাইলটি সর্বোচ্চ ১ MB হতে পারবে।'), 422);
            }
            if (!preg_match('/<svg[\s>]/i', $svg)
                || preg_match('/<script|<foreignObject|<iframe|<embed|<object|<!ENTITY|javascript:|data:text\/html/i', $svg)
                || preg_match('/\son[a-z]+\s*=/i', $svg)) {
                @unlink($target);
                return json_response($response, array('error' => 'SVG ফাইলে অননুমোদিত স্ক্রিপ্ট বা কোড আছে।'), 422);
            }
        }

        // Raster uploads are stored as WebP (SVG and animated GIF stay as is).
        $finalPath = \App\Media::convertToWebp($target, $mime);
        $finalName = basename($finalPath);

        $relative = date('Y') . '/' . date('m') . '/' . $finalName;
        $url = \App\Media::uploadPath($relative);

        return json_response($response, array('url' => $url), 201);
    }
}
