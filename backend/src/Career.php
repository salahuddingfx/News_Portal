<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Career page job applications: validation, PDF CV storage and notification.
 *
 * CV files are stored outside the web root (backend/storage/cvs/YYYY/MM/) and
 * are only served to signed-in admins through the authenticated download
 * endpoint. Raw IPs are never stored (only a per-day sha256 hash).
 */
class Career
{
    /** Maximum CV upload size (MB). */
    public const MAX_CV_MB = 5;

    /**
     * Validate and store one job application.
     *
     * @return array{ok?: bool, error?: string, status?: int, id?: int}
     */
    public static function submit(Request $request, array $body, array $files = array())
    {
        // Honeypot: real users never fill the hidden `website` field.
        $honeypot = trim(isset($body['website']) ? (string) $body['website'] : '');
        if ($honeypot !== '') {
            return array('ok' => true);
        }

        $name = self::clean(isset($body['name']) ? $body['name'] : '', 100);
        $email = strtolower(self::clean(isset($body['email']) ? $body['email'] : '', 190));
        $phone = self::clean(isset($body['phone']) ? $body['phone'] : '', 40);
        $jobTitle = self::clean(isset($body['job_title']) ? $body['job_title'] : '', 160);
        $cover = self::clean(isset($body['cover_letter']) ? $body['cover_letter'] : '', 5000, true);

        if (mb_strlen($name, 'UTF-8') < 2) {
            return array('error' => 'আপনার নাম অন্তত ২ অক্ষরের হতে হবে।', 'status' => 422);
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return array('error' => 'সঠিক ইমেইল ঠিকানা দিন।', 'status' => 422);
        }
        $digits = preg_replace('/\D+/', '', $phone);
        if ($phone === '' || strlen((string) $digits) < 6 || strlen((string) $digits) > 18) {
            return array('error' => 'সঠিক মোবাইল নম্বর দিন।', 'status' => 422);
        }
        if (mb_strlen($jobTitle, 'UTF-8') < 2) {
            return array('error' => 'আবেদন করতে পদ নির্বাচন করুন।', 'status' => 422);
        }

        $ip = RateLimit::ip($request, isset($body['ip']) ? $body['ip'] : '');
        if (!RateLimit::hit('career:ip:' . $ip, 4, 3600)) {
            return array(
                'error' => 'অনেকবার আবেদন করা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।',
                'status' => 429,
            );
        }

        // CV (PDF) is required.
        $file = isset($files['cv']) ? $files['cv'] : null;
        if (!$file) {
            return array('error' => 'সিভি (PDF) সংযুক্ত করুন।', 'status' => 422);
        }
        $uploadError = $file->getError();
        if ($uploadError === UPLOAD_ERR_INI_SIZE || $uploadError === UPLOAD_ERR_FORM_SIZE) {
            return array('error' => 'ফাইলটি সার্ভারের সর্বোচ্চ সীমার চেয়ে বড়।', 'status' => 422);
        }
        if ($uploadError === UPLOAD_ERR_NO_FILE) {
            return array('error' => 'সিভি (PDF) সংযুক্ত করুন।', 'status' => 422);
        }
        if ($uploadError !== UPLOAD_ERR_OK) {
            return array('error' => 'সিভি আপলোড করা যায়নি — আবার চেষ্টা করুন।', 'status' => 422);
        }
        if ($file->getSize() > self::MAX_CV_MB * 1024 * 1024) {
            return array(
                'error' => 'সিভির আকার সর্বোচ্চ ' . self::MAX_CV_MB . ' MB হতে পারবে।',
                'status' => 422,
            );
        }

        // Reject anything that is not a real PDF (client MIME is not trusted).
        $stream = $file->getStream();
        $head = '';
        if ($stream->isReadable()) {
            $head = (string) $stream->read(5);
            if ($stream->isSeekable()) {
                $stream->rewind();
            }
        }
        if ($head !== '%PDF-') {
            return array('error' => 'শুধু PDF ফরম্যাটের সিভি আপলোড করুন।', 'status' => 422);
        }

        $dir = __DIR__ . '/../storage/cvs/' . date('Y') . '/' . date('m');
        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            return array('error' => 'সিভি সংরক্ষণ করা যায়নি — পরে আবার চেষ্টা করুন।', 'status' => 500);
        }
        $fileName = date('Ymd-His') . '-' . bin2hex(random_bytes(6)) . '.pdf';
        $target = $dir . '/' . $fileName;
        try {
            $file->moveTo($target);
        } catch (\Throwable $e) {
            return array('error' => 'সিভি সংরক্ষণ করা যায়নি — পরে আবার চেষ্টা করুন।', 'status' => 500);
        }
        if (!is_file($target)) {
            return array('error' => 'সিভি সংরক্ষণ করা যায়নি — পরে আবার চেষ্টা করুন।', 'status' => 500);
        }

        $relative = date('Y') . '/' . date('m') . '/' . $fileName;
        $originalName = self::clean($file->getClientFilename() ?: 'cv.pdf', 180);
        if ($originalName === '') {
            $originalName = 'cv.pdf';
        }
        $size = (int) filesize($target);
        $ipHash = hash('sha256', $ip . '|' . date('Y-m-d'));

        Database::query(
            'INSERT INTO job_applications
                (job_title, name, email, phone, cover_letter, cv_path, cv_name, cv_size, status, ip_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, \'new\', ?)',
            array($jobTitle, $name, $email, $phone, Crypto::encrypt($cover), $relative, $originalName, $size, $ipHash)
        );
        $id = (int) Database::pdo()->lastInsertId();

        Events::emit('contact.application.created', 'application', (string) $id, array(
            'id' => $id,
            'name' => $name,
            'jobTitle' => $jobTitle,
        ));

        // Optional email notification (non-fatal).
        $settings = Settings::all();
        $to = '';
        if (isset($settings['career']['applyEmail'])) {
            $to = trim((string) $settings['career']['applyEmail']);
        }
        if ($to === '' && isset($settings['brand']['careerEmail'])) {
            $to = trim((string) $settings['brand']['careerEmail']);
        }
        if ($to === '' && isset($settings['contact']['email'])) {
            $to = trim((string) $settings['contact']['email']);
        }
        if ($to !== '') {
            try {
                Mailer::sendCareerNotification($to, $jobTitle, $name, $email, $phone, $cover);
            } catch (\Throwable $e) {
                error_log('Career notification mail failed: ' . $e->getMessage());
            }
        }

        return array('ok' => true, 'id' => $id);
    }

    private static function clean($value, $max, $multiline = false)
    {
        $value = (string) $value;
        $value = str_replace("\r\n", "\n", $value);
        $value = str_replace("\r", "\n", $value);
        $value = strip_tags($value);
        if ($multiline) {
            $value = preg_replace('/[^\P{C}\n]+/u', '', $value);
            $value = preg_replace("/\n{3,}/", "\n\n", $value);
        } else {
            $value = preg_replace('/[\p{C}]+/u', ' ', $value);
            $value = preg_replace('/\s+/u', ' ', $value);
        }
        $value = trim((string) $value);
        if (function_exists('mb_substr')) {
            return mb_substr($value, 0, $max, 'UTF-8');
        }
        return substr($value, 0, $max);
    }
}
