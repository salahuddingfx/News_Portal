<?php

namespace App\Admin;

use App\Auth;
use App\Helpers;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class LoginController
{
    public function show(Request $request, Response $response): Response
    {
        if (Auth::check()) {
            Helpers::redirect('/admin');
        }
        View::render('login', array('flash' => Helpers::pullFlash()));
        return $response;
    }

    public function login(Request $request, Response $response): Response
    {
        $body = (array) $request->getParsedBody();
        $username = isset($body['username']) ? (string) $body['username'] : '';
        $password = isset($body['password']) ? (string) $body['password'] : '';

        if (Auth::login($username, $password)) {
            Helpers::redirect('/admin');
        }

        Helpers::flash('error', 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।');
        Helpers::redirect('/admin/login');
    }

    public function logout(Request $request, Response $response): Response
    {
        Auth::logout();
        Helpers::redirect('/admin/login');
    }
}
