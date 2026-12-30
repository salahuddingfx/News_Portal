<?php

namespace App\Admin;

use App\Events;
use App\Rbac;
use App\Settings;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * GET  /api/admin/settings          — every stored key (or {} for missing)
 * POST /api/admin/settings          — {key, value}; keys limited to the allowlist
 */
class SettingsController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'settings.manage')) !== null) {
            return $deny;
        }
        return json_response($response, Settings::all());
    }

    public function update(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'settings.manage')) !== null) {
            return $deny;
        }
        $body = (array) $request->getParsedBody();
        $key = isset($body['key']) ? (string) $body['key'] : '';

        if (!in_array($key, Settings::KEYS, true)) {
            return json_response($response, array('error' => 'অচেনা সেটিংস কী।'), 422);
        }
        if (!array_key_exists('value', $body)) {
            return json_response($response, array('error' => 'value লাগবে।'), 422);
        }

        $value = $this->normalizeValue($key, $body['value']);
        Settings::set($key, $value);
        Events::emit('settings.updated', 'settings', $key, array('key' => $key));

        // Keep the Facebook page link consistent everywhere it appears:
        // footer social icons, footer/contact block, contact page, brand.
        $this->syncFacebook($key, $value);

        return json_response($response, array('ok' => true, 'key' => $key));
    }

    /**
     * Normalise user-entered external links (social icons, ad click-throughs,
     * Facebook page fields) so `facebook.com/page` becomes a real absolute URL
     * instead of a broken relative link on the site.
     */
    private function normalizeValue($key, $value)
    {
        if (!is_array($value)) {
            return $value;
        }
        if ($key === 'footer' && isset($value['social']) && is_array($value['social'])) {
            foreach ($value['social'] as $i => $item) {
                if (is_array($item) && array_key_exists('href', $item)) {
                    $value['social'][$i]['href'] = self::externalUrl($item['href']);
                }
            }
        }
        if (($key === 'brand' || $key === 'contact') && array_key_exists('facebook', $value)) {
            $value['facebook'] = self::externalUrl($value['facebook']);
        }
        if ($key === 'ads' && is_array($value)) {
            foreach ($value as $slot => $ad) {
                if (is_array($ad) && array_key_exists('href', $ad)) {
                    $value[$slot]['href'] = self::externalUrl($ad['href']);
                }
            }
        }
        return $value;
    }

    private static function externalUrl($url)
    {
        $url = trim((string) $url);
        if ($url === '') {
            return '';
        }
        if (preg_match('#^https?://#i', $url)) {
            return $url;
        }
        if (strpos($url, '//') === 0) {
            return 'https:' . $url;
        }
        if ($url[0] === '/' || $url[0] === '#' || preg_match('#^(mailto:|tel:)#i', $url)) {
            return $url;
        }
        // Drop unsafe schemes such as javascript: / data:.
        if (preg_match('#^[a-z][a-z0-9+.-]*:#i', $url)) {
            return '';
        }
        return 'https://' . $url;
    }

    /** Resolve the Facebook page URL from the section being saved. */
    private function facebookFrom($key, $value)
    {
        if (!is_array($value)) {
            return null;
        }
        if ($key === 'footer') {
            $social = isset($value['social']) && is_array($value['social']) ? $value['social'] : array();
            foreach ($social as $item) {
                if (!is_array($item)) {
                    continue;
                }
                $icon = isset($item['icon']) ? strtolower((string) $item['icon']) : '';
                $name = isset($item['name']) ? strtolower((string) $item['name']) : '';
                if ($icon === 'facebook' || strpos($name, 'facebook') !== false) {
                    $href = isset($item['href']) ? trim((string) $item['href']) : '';
                    if ($href !== '') {
                        return $href;
                    }
                }
            }
            return null;
        }
        if ($key === 'brand' || $key === 'contact') {
            $href = isset($value['facebook']) ? trim((string) $value['facebook']) : '';
            return $href !== '' ? $href : null;
        }
        return null;
    }

    /**
     * Mirror the Facebook URL into the other settings sections that expose it
     * so editing any one of them updates the whole site consistently.
     */
    private function syncFacebook($key, $value)
    {
        $facebook = $this->facebookFrom($key, $value);
        if ($facebook === null) {
            return;
        }

        if ($key !== 'contact') {
            $contact = Settings::get('contact', array());
            if (!is_array($contact)) {
                $contact = array();
            }
            if ((isset($contact['facebook']) ? (string) $contact['facebook'] : '') !== $facebook) {
                $contact['facebook'] = $facebook;
                Settings::set('contact', $contact);
                Events::emit('settings.updated', 'settings', 'contact', array('key' => 'contact'));
            }
        }

        if ($key !== 'brand') {
            $brand = Settings::get('brand', array());
            if (!is_array($brand)) {
                $brand = array();
            }
            if ((isset($brand['facebook']) ? (string) $brand['facebook'] : '') !== $facebook) {
                $brand['facebook'] = $facebook;
                Settings::set('brand', $brand);
                Events::emit('settings.updated', 'settings', 'brand', array('key' => 'brand'));
            }
        }

        if ($key !== 'footer') {
            $footer = Settings::get('footer', array());
            if (!is_array($footer)) {
                $footer = array();
            }
            $social = isset($footer['social']) && is_array($footer['social']) ? $footer['social'] : array();
            $changed = false;
            foreach ($social as $i => $item) {
                if (!is_array($item)) {
                    continue;
                }
                $icon = isset($item['icon']) ? strtolower((string) $item['icon']) : '';
                $name = isset($item['name']) ? strtolower((string) $item['name']) : '';
                if ($icon === 'facebook' || strpos($name, 'facebook') !== false) {
                    if ((isset($item['href']) ? (string) $item['href'] : '') !== $facebook) {
                        $social[$i]['href'] = $facebook;
                        $changed = true;
                    }
                    break;
                }
            }
            if ($changed) {
                $footer['social'] = $social;
                Settings::set('footer', $footer);
                Events::emit('settings.updated', 'settings', 'footer', array('key' => 'footer'));
            }
        }
    }
}
