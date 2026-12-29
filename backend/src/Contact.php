<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Public contact form messages: validation + storage in `contact_messages`.
 * Raw IPs are never stored (only a per-day sha256 hash for abuse handling).
 */
class Contact
{
    /**
     * Validate and store one message.
     *
     * @return array{ok?: bool, error?: string, status?: int, id?: int}
     */
    public static function submit(Request $request, array $body)
    {
        // Honeypot: real users never fill the hidden `website` field.
        $honeypot = trim(isset($body['website']) ? (string) $body['website'] : '');
        if ($honeypot !== '') {
            return array('ok' => true);
        }

        $name = self::clean(isset($body['name']) ? $body['name'] : '', 100);
        $email = strtolower(self::clean(isset($body['email']) ? $body['email'] : '', 190));
        $subject = self::clean(isset($body['subject']) ? $body['subject'] : '', 200);
        $message = self::clean(isset($body['message']) ? $body['message'] : '', 5000, true);

        if (mb_strlen($name, 'UTF-8') < 2) {
            return array('error' => 'আপনার নাম অন্তত ২ অক্ষরের হতে হবে।', 'status' => 422);
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return array('error' => 'সঠিক ইমেইল ঠিকানা দিন।', 'status' => 422);
        }
        if (mb_strlen($message, 'UTF-8') < 5) {
            return array('error' => 'আপনার বার্তা অন্তত ৫ অক্ষরের হতে হবে।', 'status' => 422);
        }

        $ip = RateLimit::ip($request, isset($body['ip']) ? $body['ip'] : '');
        if (!RateLimit::hit('contact:ip:' . $ip, 5, 3600)) {
            return array(
                'error' => 'অনেকবার বার্তা পাঠানো হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।',
                'status' => 429,
            );
        }

        $ipHash = hash('sha256', $ip . '|' . date('Y-m-d'));
        Database::query(
            'INSERT INTO contact_messages (name, email, subject, message, status, ip_hash)
             VALUES (?, ?, ?, ?, \'new\', ?)',
            array($name, $email, $subject, Crypto::encrypt($message), $ipHash)
        );
        $id = (int) Database::pdo()->lastInsertId();

        Events::emit('contact.created', 'contact', (string) $id, array(
            'id' => $id,
            'name' => $name,
            'subject' => $subject,
        ));

        // Optional email notification to the site's contact address (non-fatal).
        $settings = Settings::all();
        $to = isset($settings['contact']['email']) ? trim((string) $settings['contact']['email']) : '';
        if ($to === '' && isset($settings['brand']['email'])) {
            $to = trim((string) $settings['brand']['email']);
        }
        if ($to !== '') {
            try {
                Mailer::sendContactNotification($to, $name, $email, $subject, $message);
            } catch (\Throwable $e) {
                error_log('Contact notification mail failed: ' . $e->getMessage());
            }
        }

        // Send a confirmation email back to the visitor (non-fatal).
        try {
            Mailer::sendContactConfirmation($email, $name, $subject);
        } catch (\Throwable $e) {
            error_log('Contact confirmation mail failed: ' . $e->getMessage());
        }

        return array('ok' => true, 'id' => $id);
    }

    private static function clean($value, $max, $multiline = false)
    {
        $value = (string) $value;
        $value = str_replace("\r\n", "\n", $value);
        $value = str_replace("\r", "\n", $value);
        $value = strip_tags($value);
        // Keep line breaks for the message body; collapse other control chars.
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
