<?php

namespace App;

use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Public newsletter subscriptions: validation, storage in
 * `newsletter_subscribers`, welcome email, and 1-click unsubscribe.
 */
class Newsletter
{
    /**
     * Validate and store/re-activate a subscriber.
     *
     * @return array{ok?: bool, already?: bool, error?: string, status?: int}
     */
    public static function subscribe(Request $request, array $body)
    {
        $honeypot = trim(isset($body['website']) ? (string) $body['website'] : '');
        if ($honeypot !== '') {
            return array('ok' => true);
        }

        $email = strtolower(trim(str_replace(array("\r", "\n"), '', isset($body['email']) ? (string) $body['email'] : '')));
        $name = trim(preg_replace('/\s+/u', ' ', strip_tags(isset($body['name']) ? (string) $body['name'] : '')));
        if (function_exists('mb_substr')) {
            $name = mb_substr($name, 0, 100, 'UTF-8');
        } else {
            $name = substr($name, 0, 100);
        }

        if ($email === '' || strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return array('error' => 'সঠিক ইমেইল ঠিকানা দিন।', 'status' => 422);
        }

        $ip = RateLimit::ip($request, isset($body['ip']) ? $body['ip'] : '');
        if (!RateLimit::hit('newsletter:ip:' . $ip, 10, 3600)) {
            return array(
                'error' => 'অনেকবার চেষ্টা করা হয়েছে — একটু পরে আবার চেষ্টা করুন।',
                'status' => 429,
            );
        }

        $existing = Database::one(
            'SELECT id, name, status, unsubscribe_token FROM newsletter_subscribers WHERE email = ?',
            array($email)
        );

        if ($existing && $existing['status'] === 'active') {
            return array('ok' => true, 'already' => true);
        }

        $ipHash = hash('sha256', $ip . '|' . date('Y-m-d'));
        if ($existing) {
            $token = (string) $existing['unsubscribe_token'];
            if ($token === '') {
                $token = bin2hex(random_bytes(24));
            }
            $finalName = $name !== '' ? $name : (string) $existing['name'];
            Database::query(
                'UPDATE newsletter_subscribers
                 SET status = \'active\', name = ?, unsubscribe_token = ?, ip_hash = ?
                 WHERE id = ?',
                array($finalName, $token, $ipHash, (int) $existing['id'])
            );
            $id = (int) $existing['id'];
        } else {
            $token = bin2hex(random_bytes(24));
            $finalName = $name;
            Database::query(
                'INSERT INTO newsletter_subscribers (email, name, status, unsubscribe_token, ip_hash)
                 VALUES (?, ?, \'active\', ?, ?)',
                array($email, $finalName, $token, $ipHash)
            );
            $id = (int) Database::pdo()->lastInsertId();
        }

        Events::emit('newsletter.subscribed', 'newsletter', (string) $id, array(
            'id' => $id,
            'email' => $email,
        ));

        try {
            Mailer::sendNewsletterWelcome($email, $finalName, self::unsubscribeUrl($token));
        } catch (\Throwable $e) {
            error_log('Newsletter welcome mail failed: ' . $e->getMessage());
        }

        return array('ok' => true);
    }

    public static function unsubscribe($token)
    {
        $token = trim((string) $token);
        if ($token === '' || !preg_match('/^[a-f0-9]{32,64}$/i', $token)) {
            return false;
        }
        $row = Database::one(
            'SELECT id, status FROM newsletter_subscribers WHERE unsubscribe_token = ?',
            array($token)
        );
        if (!$row) {
            return false;
        }
        if ($row['status'] !== 'unsubscribed') {
            Database::query(
                'UPDATE newsletter_subscribers SET status = \'unsubscribed\' WHERE id = ?',
                array((int) $row['id'])
            );
            Events::emit('newsletter.unsubscribed', 'newsletter', (string) $row['id'], array(
                'id' => (int) $row['id'],
            ));
        }
        return true;
    }

    public static function unsubscribeUrl($token)
    {
        $base = rtrim((string) Config::get('APP_BASE_URL', 'https://api.focuscoxsbazar.com'), '/');
        return $base . '/api/newsletter/unsubscribe?token=' . urlencode((string) $token);
    }

    public static function unsubscribeHtml($success)
    {
        $siteUrl = htmlspecialchars(rtrim((string) Config::get('SITE_URL', 'https://focuscoxsbazar.com'), '/'), ENT_QUOTES, 'UTF-8');
        $title = $success ? 'নিউজলেটার আনসাবস্ক্রাইব সম্পন্ন' : 'লিংকটি সঠিক নয়';
        $msg = $success
            ? 'আপনাকে ফোকাস কক্সবাজার নিউজলেটার থেকে আনসাবস্ক্রাইব করা হয়েছে। ভবিষ্যতে আর নিউজলেটার ইমেইল পাঠানো হবে না।'
            : 'এই আনসাবস্ক্রাইব লিংকটি সঠিক নয় বা মেয়াদোত্তীর্ণ হয়েছে।';

        return '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            . '<title>' . $title . '</title></head>'
            . '<body style="margin:0;padding:32px 16px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<div style="max-width:480px;margin:40px auto;background:#fff;border:1px solid #e3e5ea;border-radius:14px;padding:28px;text-align:center;">'
            . '<div style="font-size:13px;font-weight:700;color:#d12026;margin-bottom:8px;">ফোকাস কক্সবাজার</div>'
            . '<h1 style="margin:0 0 12px;font-size:21px;color:#2f343f;">' . $title . '</h1>'
            . '<p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#4b5563;">' . $msg . '</p>'
            . '<a href="' . $siteUrl . '" style="display:inline-block;background:#d12026;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-size:14px;font-weight:700;">হোমপেজে ফিরে যান</a>'
            . '</div></body></html>';
    }
}
