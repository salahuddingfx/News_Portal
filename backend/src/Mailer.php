<?php

namespace App;

/**
 * Minimal mail helper for password-reset links.
 *
 * `MAIL_DRIVER=mail` (default) uses PHP's mail() / the host sendmail (cPanel).
 * `MAIL_DRIVER=log` appends the message to backend/storage/mail.log for local
 * development/testing (never enable it on production).
 */
class Mailer
{
    public static function sendPasswordReset($to, $name, $resetLink, $minutes = 30)
    {
        $to = trim((string) $to);
        if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return false;
        }

        $fromEmail = (string) Config::get('MAIL_FROM', 'no-reply@focuscoxsbazar.com');
        $fromName = (string) Config::get('MAIL_FROM_NAME', "The Focus Cox's Bazar");
        $safeName = htmlspecialchars(($name !== '' ? $name : 'অ্যাডমিন'), ENT_QUOTES, 'UTF-8');
        $safeLink = htmlspecialchars($resetLink, ENT_QUOTES, 'UTF-8');
        $subject = 'পাসওয়ার্ড রিসেট — ফোকাস কক্সবাজার অ্যাডমিন';

        $body = '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:24px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e5ea;border-radius:12px;">'
            . '<tr><td style="padding:26px 28px;">'
            . '<div style="font-size:13px;color:#d12026;font-weight:700;letter-spacing:.3px;">ফোকাস কক্সবাজার অ্যাডমিন</div>'
            . '<h1 style="margin:10px 0 14px;font-size:21px;line-height:1.4;color:#2f343f;">পাসওয়ার্ড রিসেট করুন</h1>'
            . '<p style="margin:0 0 14px;font-size:15px;line-height:1.75;">প্রিয় ' . $safeName . ',</p>'
            . '<p style="margin:0 0 18px;font-size:15px;line-height:1.75;">আপনার অ্যাডমিন অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার জন্য একটি অনুরোধ পাওয়া গেছে। নিচের বোতামে ক্লিক করে নতুন পাসওয়ার্ড নির্ধারণ করুন।</p>'
            . '<p style="margin:0 0 22px;text-align:center;"><a href="' . $safeLink . '" '
            . 'style="display:inline-block;background:#d12026;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-size:15px;font-weight:700;">নতুন পাসওয়ার্ড নির্ধারণ করুন</a></p>'
            . '<p style="margin:0 0 10px;font-size:13px;line-height:1.7;color:#6b7280;">এই লিংকটি ' . (int) $minutes . ' মিনিট পর্যন্ত বৈধ এবং একবারই ব্যবহার করা যাবে। যদি আপনি এই অনুরোধ না করে থাকেন, তবে এই ইমেইলটি উপেক্ষা করুন — আপনার বর্তমান পাসওয়ার্ড অপরিবর্তিত থাকবে।</p>'
            . '<p style="margin:0;font-size:12px;line-height:1.7;color:#6b7280;word-break:break-all;">বোতাম কাজ না করলে এই লিংক কপি করে ব্রাউজারে খুলুন:<br><a href="' . $safeLink . '" style="color:#d12026;">' . $safeLink . '</a></p>'
            . '</td></tr></table></body></html>';

        if (Config::get('MAIL_DRIVER', 'mail') === 'log') {
            $dir = __DIR__ . '/../storage';
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            $entry = '[' . date('Y-m-d H:i:s') . "]\nTo: {$to}\nFrom: {$fromName} <{$fromEmail}>\nSubject: {$subject}\nLink: {$resetLink}\n\n";
            return @file_put_contents($dir . '/mail.log', $entry, FILE_APPEND | LOCK_EX) !== false;
        }

        $headers = array(
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'From: ' . self::encodeHeader($fromName) . ' <' . $fromEmail . '>',
            'Reply-To: ' . $fromEmail,
        );
        return @mail(
            $to,
            self::encodeHeader($subject),
            $body,
            implode("\r\n", $headers)
        );
    }

    /**
     * Notify the site's contact address about a new contact-form message.
     * Returns false quietly when the recipient address is invalid.
     */
    public static function sendContactNotification($to, $name, $email, $subject, $message)
    {
        $to = trim((string) $to);
        if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return false;
        }

        $fromEmail = (string) Config::get('MAIL_FROM', 'no-reply@focuscoxsbazar.com');
        $fromName = (string) Config::get('MAIL_FROM_NAME', "The Focus Cox's Bazar");
        $safeName = htmlspecialchars((string) $name, ENT_QUOTES, 'UTF-8');
        $safeEmail = htmlspecialchars((string) $email, ENT_QUOTES, 'UTF-8');
        $safeSubject = htmlspecialchars((string) $subject !== '' ? (string) $subject : 'যোগাযোগ ফর্ম বার্তা', ENT_QUOTES, 'UTF-8');
        $safeMessage = nl2br(htmlspecialchars((string) $message, ENT_QUOTES, 'UTF-8'));
        $mailSubject = 'নতুন যোগাযোগ বার্তা — ' . $safeSubject;

        $body = '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:24px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e5ea;border-radius:12px;">'
            . '<tr><td style="padding:26px 28px;">'
            . '<div style="font-size:13px;color:#d12026;font-weight:700;">ফোকাস কক্সবাজার — যোগাযোগ ফর্ম</div>'
            . '<h1 style="margin:10px 0 14px;font-size:20px;color:#2f343f;">' . $safeSubject . '</h1>'
            . '<p style="margin:0 0 6px;font-size:14px;"><strong>প্রেরক:</strong> ' . $safeName . '</p>'
            . '<p style="margin:0 0 18px;font-size:14px;"><strong>ইমেইল:</strong> <a href="mailto:' . $safeEmail . '">' . $safeEmail . '</a></p>'
            . '<div style="border-top:1px solid #e3e5ea;padding-top:16px;font-size:15px;line-height:1.8;">' . $safeMessage . '</div>'
            . '</td></tr></table></body></html>';

        if (Config::get('MAIL_DRIVER', 'mail') === 'log') {
            $dir = __DIR__ . '/../storage';
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            $entry = '[' . date('Y-m-d H:i:s') . "]\nTo: {$to}\nFrom: {$fromName} <{$fromEmail}>\nSubject: {$mailSubject}\nFrom visitor: {$name} <{$email}>\n{$message}\n\n";
            return @file_put_contents($dir . '/mail.log', $entry, FILE_APPEND | LOCK_EX) !== false;
        }

        $headers = array(
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'From: ' . self::encodeHeader($fromName) . ' <' . $fromEmail . '>',
            'Reply-To: ' . $email,
        );
        return @mail($to, self::encodeHeader($mailSubject), $body, implode("\r\n", $headers));
    }

    /**
     * Notify the careers address about a new job application. The CV itself
     * stays in the admin panel (private storage); this mail only summarises.
     */
    public static function sendCareerNotification($to, $jobTitle, $name, $email, $phone, $cover = '')
    {
        $to = trim((string) $to);
        if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return false;
        }

        $fromEmail = (string) Config::get('MAIL_FROM', 'no-reply@focuscoxsbazar.com');
        $fromName = (string) Config::get('MAIL_FROM_NAME', "The Focus Cox's Bazar");
        $safeJob = htmlspecialchars((string) $jobTitle, ENT_QUOTES, 'UTF-8');
        $safeName = htmlspecialchars((string) $name, ENT_QUOTES, 'UTF-8');
        $safeEmail = htmlspecialchars((string) $email, ENT_QUOTES, 'UTF-8');
        $safePhone = htmlspecialchars((string) $phone, ENT_QUOTES, 'UTF-8');
        $safeCover = nl2br(htmlspecialchars((string) $cover, ENT_QUOTES, 'UTF-8'));
        $mailSubject = 'নতুন চাকরির আবেদন — ' . $safeJob;

        $body = '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:24px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e5ea;border-radius:12px;">'
            . '<tr><td style="padding:26px 28px;">'
            . '<div style="font-size:13px;color:#d12026;font-weight:700;">ফোকাস কক্সবাজার — ক্যারিয়ার আবেদন</div>'
            . '<h1 style="margin:10px 0 14px;font-size:20px;color:#2f343f;">পদ: ' . $safeJob . '</h1>'
            . '<p style="margin:0 0 6px;font-size:14px;"><strong>আবেদনকারী:</strong> ' . $safeName . '</p>'
            . '<p style="margin:0 0 6px;font-size:14px;"><strong>ইমেইল:</strong> <a href="mailto:' . $safeEmail . '">' . $safeEmail . '</a></p>'
            . '<p style="margin:0 0 18px;font-size:14px;"><strong>মোবাইল:</strong> ' . $safePhone . '</p>'
            . ($safeCover !== '' ? '<div style="border-top:1px solid #e3e5ea;padding-top:16px;font-size:15px;line-height:1.8;">' . $safeCover . '</div>' : '')
            . '<p style="margin:18px 0 0;font-size:13px;color:#6b7280;">সিভি (PDF) অ্যাডমিন প্যানেলের “চাকরির আবেদন” তালিকায় সংরক্ষিত আছে।</p>'
            . '</td></tr></table></body></html>';

        if (Config::get('MAIL_DRIVER', 'mail') === 'log') {
            $dir = __DIR__ . '/../storage';
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            $entry = '[' . date('Y-m-d H:i:s') . "]\nTo: {$to}\nFrom: {$fromName} <{$fromEmail}>\nSubject: {$mailSubject}\nApplicant: {$name} <{$email}> / {$phone}\nPosition: {$jobTitle}\n{$cover}\n\n";
            return @file_put_contents($dir . '/mail.log', $entry, FILE_APPEND | LOCK_EX) !== false;
        }

        $headers = array(
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'From: ' . self::encodeHeader($fromName) . ' <' . $fromEmail . '>',
            'Reply-To: ' . $email,
        );
        return @mail($to, self::encodeHeader($mailSubject), $body, implode("\r\n", $headers));
    }

    private static function encodeHeader($value)
    {
        if (function_exists('mb_encode_mimeheader')) {
            return mb_encode_mimeheader($value, 'UTF-8', 'B', "\r\n");
        }
        return $value;
    }
}
