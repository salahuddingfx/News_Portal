<?php

namespace App;

/**
 * Mail helper for password resets, contact messages, and career applications.
 *
 * `MAIL_DRIVER=mail` (default) uses PHP's mail() / the host sendmail (cPanel).
 * `MAIL_DRIVER=smtp` connects directly to an SMTP server (e.g. cPanel port 465 SSL).
 * `MAIL_DRIVER=log` appends the message to backend/storage/mail.log for local
 * development/testing (never enable it on production).
 */
class Mailer
{
    public static function sendPasswordReset($to, $name, $resetLink, $minutes = 30)
    {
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

        return self::deliver($to, $subject, $body, '', "Link: {$resetLink}");
    }

    /**
     * Notify the site's contact address about a new contact-form message.
     * Returns false quietly when the recipient address is invalid.
     */
    public static function sendContactNotification($to, $name, $email, $subject, $message)
    {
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

        return self::deliver($to, $mailSubject, $body, (string) $email, "From visitor: {$name} <{$email}>\n{$message}");
    }

    /**
     * Notify the careers address about a new job application. The CV itself
     * stays in the admin panel (private storage); this mail only summarises.
     */
    public static function sendCareerNotification($to, $jobTitle, $name, $email, $phone, $cover = '')
    {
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

        return self::deliver($to, $mailSubject, $body, (string) $email, "Applicant: {$name} <{$email}> / {$phone}\nPosition: {$jobTitle}\n{$cover}");
    }

    /**
     * Send an automatic confirmation email to the visitor who submitted the
     * contact form.
     */
    public static function sendContactConfirmation($to, $name, $subject)
    {
        $safeName = htmlspecialchars(($name !== '' ? (string) $name : 'সুধী'), ENT_QUOTES, 'UTF-8');
        $safeSubject = htmlspecialchars((string) $subject !== '' ? (string) $subject : 'যোগাযোগ বার্তা', ENT_QUOTES, 'UTF-8');
        $mailSubject = 'আপনার বার্তা গ্রহণ করা হয়েছে — ফোকাস কক্সবাজার';

        $body = '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:24px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e5ea;border-radius:12px;">'
            . '<tr><td style="padding:26px 28px;">'
            . '<div style="font-size:13px;color:#d12026;font-weight:700;">ফোকাস কক্সবাজার — যোগাযোগ নিশ্চিতকরণ</div>'
            . '<h1 style="margin:10px 0 14px;font-size:20px;color:#2f343f;">আপনার বার্তা আমরা পেয়েছি</h1>'
            . '<p style="margin:0 0 14px;font-size:15px;line-height:1.75;">প্রিয় ' . $safeName . ',</p>'
            . '<p style="margin:0 0 14px;font-size:15px;line-height:1.75;">“' . $safeSubject . '” বিষয়ে আপনার পাঠানো বার্তাটি আমাদের কাছে পৌঁছেছে। আমাদের টিম বার্তাটি পর্যালোচনা করে শীঘ্রই আপনার সাথে যোগাযোগ করবে।</p>'
            . '<p style="margin:0;font-size:13px;line-height:1.7;color:#6b7280;">যোগাযোগ করার জন্য ধন্যবাদ — The Focus Cox\'s Bazar।</p>'
            . '</td></tr></table></body></html>';

        return self::deliver($to, $mailSubject, $body, '', "Contact confirmation for: {$name} ({$subject})");
    }

    /**
     * Send a welcome email to a new newsletter subscriber.
     */
    public static function sendNewsletterWelcome($to, $name, $unsubscribeUrl)
    {
        $safeName = htmlspecialchars(($name !== '' ? (string) $name : 'পাঠক'), ENT_QUOTES, 'UTF-8');
        $safeUnsub = htmlspecialchars((string) $unsubscribeUrl, ENT_QUOTES, 'UTF-8');
        $siteUrl = htmlspecialchars(rtrim((string) Config::get('SITE_URL', 'https://focuscoxsbazar.com'), '/'), ENT_QUOTES, 'UTF-8');
        $mailSubject = 'নিউজলেটার সাবস্ক্রিপশন নিশ্চিত হয়েছে — ফোকাস কক্সবাজার';

        $body = '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:24px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e5ea;border-radius:12px;">'
            . '<tr><td style="padding:26px 28px;">'
            . '<div style="font-size:13px;color:#d12026;font-weight:700;">ফোকাস কক্সবাজার — নিউজলেটার</div>'
            . '<h1 style="margin:10px 0 14px;font-size:20px;color:#2f343f;">স্বাগতম! আপনার সাবস্ক্রিপশন সক্রিয় হয়েছে</h1>'
            . '<p style="margin:0 0 14px;font-size:15px;line-height:1.75;">প্রিয় ' . $safeName . ',</p>'
            . '<p style="margin:0 0 18px;font-size:15px;line-height:1.75;">কক্সবাজার ও দেশের সর্বশেষ গুরুত্বপূর্ণ খবর ও বিশেষ আপডেট এখন থেকে নিয়মিত আপনার ইমেইলে পৌঁছে যাবে।</p>'
            . '<p style="margin:0 0 22px;text-align:center;"><a href="' . $siteUrl . '" '
            . 'style="display:inline-block;background:#d12026;color:#ffffff;text-decoration:none;padding:10px 22px;border-radius:8px;font-size:14px;font-weight:700;">ওয়েবসাইট ভিজিট করুন</a></p>'
            . '<p style="margin:0;font-size:12px;line-height:1.7;color:#6b7280;">আপনি চাইলে যেকোনো সময় <a href="' . $safeUnsub . '" style="color:#d12026;">এখানে ক্লিক করে আনসাবস্ক্রাইব</a> করতে পারেন।</p>'
            . '</td></tr></table></body></html>';

        return self::deliver($to, $mailSubject, $body, '', "Newsletter welcome");
    }

    /**
     * Send a news update / digest email to an active newsletter subscriber.
     *
     * @param array<int, array{title: string, excerpt: string, url: string}> $posts
     */
    public static function sendNewsletterUpdate($to, $name, $subject, $intro, array $posts, $unsubscribeUrl)
    {
        $safeSubject = htmlspecialchars((string) $subject, ENT_QUOTES, 'UTF-8');
        $safeIntro = nl2br(htmlspecialchars((string) $intro, ENT_QUOTES, 'UTF-8'));
        $safeUnsub = htmlspecialchars((string) $unsubscribeUrl, ENT_QUOTES, 'UTF-8');

        $postsHtml = '';
        foreach ($posts as $post) {
            $title = htmlspecialchars((string) ($post['title'] ?? ''), ENT_QUOTES, 'UTF-8');
            $excerpt = htmlspecialchars((string) ($post['excerpt'] ?? ''), ENT_QUOTES, 'UTF-8');
            $url = htmlspecialchars((string) ($post['url'] ?? ''), ENT_QUOTES, 'UTF-8');
            if ($title === '' || $url === '') {
                continue;
            }
            $postsHtml .= '<div style="padding:14px 0;border-top:1px solid #e3e5ea;">'
                . '<a href="' . $url . '" style="display:block;font-size:16px;font-weight:700;color:#2f343f;text-decoration:none;line-height:1.45;">' . $title . '</a>'
                . ($excerpt !== '' ? '<p style="margin:6px 0 8px;font-size:14px;line-height:1.65;color:#4b5563;">' . $excerpt . '</p>' : '')
                . '<a href="' . $url . '" style="font-size:13px;font-weight:700;color:#d12026;text-decoration:none;">বিস্তারিত পড়ুন →</a>'
                . '</div>';
        }

        $body = '<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8"></head>'
            . '<body style="margin:0;padding:24px;background:#f4f5f7;font-family:SolaimanLipi,Arial,sans-serif;color:#1f2430;">'
            . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#fff;border:1px solid #e3e5ea;border-radius:12px;">'
            . '<tr><td style="padding:26px 28px;">'
            . '<div style="font-size:13px;color:#d12026;font-weight:700;">ফোকাস কক্সবাজার — সংবাদ আপডেট</div>'
            . '<h1 style="margin:10px 0 14px;font-size:21px;line-height:1.4;color:#2f343f;">' . $safeSubject . '</h1>'
            . ($safeIntro !== '' ? '<p style="margin:0 0 16px;font-size:15px;line-height:1.75;color:#1f2430;">' . $safeIntro . '</p>' : '')
            . $postsHtml
            . '<div style="margin-top:20px;padding-top:14px;border-top:1px solid #e3e5ea;font-size:12px;line-height:1.7;color:#6b7280;">'
            . 'এই ইমেইলটি ফোকাস কক্সবাজার নিউজলেটার সাবস্ক্রাইবারদের পাঠানো হয়েছে। '
            . '<a href="' . $safeUnsub . '" style="color:#d12026;">আনসাবস্ক্রাইব করুন</a>'
            . '</div>'
            . '</td></tr></table></body></html>';

        return self::deliver($to, (string) $subject, $body, '', "Newsletter digest: {$subject}");
    }

    private static function deliver($to, $subject, $body, $replyTo = '', $logExtra = '')
    {
        $to = self::cleanAddress($to);
        if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return false;
        }

        $fromEmail = self::cleanAddress(Config::get('MAIL_FROM', 'no-reply@focuscoxsbazar.com'));
        if ($fromEmail === '' || !filter_var($fromEmail, FILTER_VALIDATE_EMAIL)) {
            $fromEmail = 'no-reply@focuscoxsbazar.com';
        }
        $fromName = self::cleanHeader((string) Config::get('MAIL_FROM_NAME', "The Focus Cox's Bazar"));
        $replyAddress = self::cleanAddress($replyTo);
        if ($replyAddress === '' || !filter_var($replyAddress, FILTER_VALIDATE_EMAIL)) {
            $replyAddress = $fromEmail;
        }

        $driver = strtolower(trim((string) Config::get('MAIL_DRIVER', 'mail')));
        if ($driver === 'log') {
            $dir = __DIR__ . '/../storage';
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            $entry = '[' . date('Y-m-d H:i:s') . "]\nTo: {$to}\nFrom: {$fromName} <{$fromEmail}>\nSubject: {$subject}\n"
                . ($logExtra !== '' ? $logExtra . "\n" : '')
                . "\n";
            return @file_put_contents($dir . '/mail.log', $entry, FILE_APPEND | LOCK_EX) !== false;
        }

        if ($driver === 'smtp') {
            return self::sendSmtp($to, $fromEmail, $fromName, $replyAddress, $subject, $body);
        }

        $headers = array(
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
            'From: ' . self::encodeHeader($fromName) . ' <' . $fromEmail . '>',
            'Reply-To: ' . $replyAddress,
        );
        return @mail(
            $to,
            self::encodeHeader($subject),
            chunk_split(base64_encode($body)),
            implode("\r\n", $headers)
        );
    }

    private static function sendSmtp($to, $fromEmail, $fromName, $replyAddress, $subject, $body)
    {
        $host = trim((string) Config::get('SMTP_HOST', ''));
        $port = (int) Config::get('SMTP_PORT', 465);
        $encryption = strtolower(trim((string) Config::get('SMTP_ENCRYPTION', 'ssl')));
        $user = trim((string) Config::get('SMTP_USER', ''));
        $pass = (string) Config::get('SMTP_PASS', '');

        if ($host === '' || $port <= 0) {
            return false;
        }

        $scheme = $encryption === 'ssl' ? 'ssl://' : 'tcp://';
        $fp = @stream_socket_client($scheme . $host . ':' . $port, $errno, $errstr, 15, STREAM_CLIENT_CONNECT);
        if (!$fp) {
            return false;
        }
        stream_set_timeout($fp, 15);

        $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', (string) ($_SERVER['SERVER_NAME'] ?? $host)) ?: 'localhost';

        $ok = self::smtpExpect($fp, array(220))
            && self::smtpCommand($fp, 'EHLO ' . $ehloHost, array(250));

        if ($ok && $encryption === 'tls') {
            $ok = self::smtpCommand($fp, 'STARTTLS', array(220))
                && @stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)
                && self::smtpCommand($fp, 'EHLO ' . $ehloHost, array(250));
        }

        if ($ok && $user !== '') {
            $ok = self::smtpCommand($fp, 'AUTH LOGIN', array(334))
                && self::smtpCommand($fp, base64_encode($user), array(334))
                && self::smtpCommand($fp, base64_encode($pass), array(235));
        }

        if ($ok) {
            $ok = self::smtpCommand($fp, 'MAIL FROM:<' . $fromEmail . '>', array(250))
                && self::smtpCommand($fp, 'RCPT TO:<' . $to . '>', array(250, 251))
                && self::smtpCommand($fp, 'DATA', array(354));
        }

        if ($ok) {
            $message = implode("\r\n", array(
                'Date: ' . date('r'),
                'To: <' . $to . '>',
                'From: ' . self::encodeHeader($fromName) . ' <' . $fromEmail . '>',
                'Reply-To: <' . $replyAddress . '>',
                'Subject: ' . self::encodeHeader($subject),
                'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $ehloHost . '>',
                'MIME-Version: 1.0',
                'Content-Type: text/html; charset=UTF-8',
                'Content-Transfer-Encoding: base64',
                '',
                chunk_split(base64_encode($body)),
                '.',
            ));
            $ok = @fwrite($fp, $message . "\r\n") !== false && self::smtpExpect($fp, array(250));
        }

        @fwrite($fp, "QUIT\r\n");
        @fclose($fp);
        return $ok;
    }

    private static function smtpCommand($fp, $command, array $expectedCodes)
    {
        if (@fwrite($fp, $command . "\r\n") === false) {
            return false;
        }
        return self::smtpExpect($fp, $expectedCodes);
    }

    private static function smtpExpect($fp, array $expectedCodes)
    {
        $code = 0;
        while (($line = @fgets($fp, 515)) !== false) {
            if (strlen($line) >= 3 && ctype_digit(substr($line, 0, 3))) {
                $code = (int) substr($line, 0, 3);
            }
            if (strlen($line) < 4 || $line[3] === ' ') {
                break;
            }
        }
        return in_array($code, $expectedCodes, true);
    }

    private static function cleanAddress($value)
    {
        return trim(str_replace(array("\r", "\n", '<', '>'), '', (string) $value));
    }

    private static function cleanHeader($value)
    {
        return trim(str_replace(array("\r", "\n"), ' ', (string) $value));
    }

    private static function encodeHeader($value)
    {
        $clean = self::cleanHeader($value);
        if ($clean === '' || !preg_match('/[^\x20-\x7E]/', $clean)) {
            return $clean;
        }
        if (function_exists('mb_encode_mimeheader')) {
            return mb_encode_mimeheader($clean, 'UTF-8', 'B', "\r\n");
        }
        return '=?UTF-8?B?' . base64_encode($clean) . '?=';
    }
}
