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

        Settings::set($key, $body['value']);
        Events::emit('settings.updated', 'settings', $key, array('key' => $key));
        return json_response($response, array('ok' => true, 'key' => $key));
    }
}
