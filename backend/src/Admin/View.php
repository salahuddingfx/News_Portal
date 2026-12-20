<?php

namespace App\Admin;

use App\Auth;
use App\Helpers;

/** Tiny PHP template renderer with a shared layout. */
class View
{
    public static function render($template, $data = array(), $layout = 'layout')
    {
        $content = self::partial($template, $data);
        if ($layout === null) {
            echo $content;
            return;
        }
        echo self::partial($layout, array_merge($data, array('content' => $content)));
    }

    public static function partial($template, $data = array())
    {
        $file = dirname(__DIR__, 2) . '/views/' . $template . '.php';
        if (!is_readable($file)) {
            throw new \RuntimeException('View not found: ' . $template);
        }
        extract($data, EXTR_SKIP);
        ob_start();
        include $file;
        return (string) ob_get_clean();
    }

    public static function csrfField()
    {
        return '<input type="hidden" name="csrf" value="' . Helpers::e(Auth::csrfToken()) . '">';
    }
}
