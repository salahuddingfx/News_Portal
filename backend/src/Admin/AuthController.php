<?php

namespace App\Admin;

use App\Auth;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/** POST /api/admin/login · POST /api/admin/logout · GET /api/admin/me */
class AuthController
{
    public function login(Request $request, Response $response): Response
    {
        $body = (array) $request->getParsedBody();
        $username = isset($body['username']) ? (string) $body['username'] : '';
        $password = isset($body['password']) ? (string) $body['password'] : '';

        $token = Auth::login($username, $password);
        if ($token === null) {
            return json_response($response, array('error' => 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।'), 401);
        }

        $user = Auth::userFromToken($token);
        return json_response($response, array('token' => $token, 'user' => $user));
    }

    public function logout(Request $request, Response $response): Response
    {
        Auth::logout(Auth::tokenFromRequest($request));
        return json_response($response, array('ok' => true));
    }

    public function me(Request $request, Response $response): Response
    {
        // The auth middleware already validated the token for this path.
        return json_response($response, array('user' => $request->getAttribute('adminUser')));
    }
}
