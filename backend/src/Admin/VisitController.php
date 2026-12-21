<?php

namespace App\Admin;

use App\Visits;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * POST /api/visits — public page-view beacon called by the Next.js site's
 * /api/track route handler (server-to-server, no auth needed).
 */
class VisitController
{
    public function store(Request $request, Response $response): Response
    {
        $body = $request->getParsedBody();
        if (!is_array($body)) {
            $body = array();
        }
        $result = Visits::record($request, $body);
        if (isset($result['error'])) {
            return json_response($response, array('error' => $result['error']), 422);
        }
        return json_response(
            $response,
            array('ok' => true, 'counted' => !empty($result['counted'])),
            201
        );
    }
}
