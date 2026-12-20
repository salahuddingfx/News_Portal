<?php

namespace App;

/** Shared view/controller helpers. */
class Helpers
{
    public static function e($value)
    {
        return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
    }

    public static function redirect($path, $status = 302)
    {
        header('Location: ' . $path, true, $status);
        exit;
    }

    public static function flash($type, $message)
    {
        Auth::start();
        $_SESSION['flash'] = array('type' => $type, 'message' => $message);
    }

    public static function pullFlash()
    {
        Auth::start();
        if (empty($_SESSION['flash'])) {
            return null;
        }
        $flash = $_SESSION['flash'];
        unset($_SESSION['flash']);
        return $flash;
    }

    /** Simple Bengali month/date label: ২২ নভেম্বর ২০২৬. */
    public static function bnDate($datetime)
    {
        if (!$datetime) {
            return '';
        }
        $months = array(
            1 => 'জানুয়ারি', 2 => 'ফেব্রুয়ারি', 3 => 'মার্চ', 4 => 'এপ্রিল',
            5 => 'মে', 6 => 'জুন', 7 => 'জুলাই', 8 => 'আগস্ট',
            9 => 'সেপ্টেম্বর', 10 => 'অক্টোবর', 11 => 'নভেম্বর', 12 => 'ডিসেম্বর',
        );
        $ts = strtotime($datetime);
        if ($ts === false) {
            return (string) $datetime;
        }
        $bn = array('০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯');
        $day = strtr((string) date('j', $ts), $bn);
        $year = strtr((string) date('Y', $ts), $bn);
        return $day . ' ' . $months[(int) date('n', $ts)] . ' ' . $year;
    }
}
