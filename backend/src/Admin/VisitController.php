<?php

namespace App\Admin;

use App\Events;
use App\RateLimit;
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
        // Cap accepted beacons per visitor IP so the table cannot be flooded.
        $ip = RateLimit::ip($request, isset($body['ip']) ? (string) $body['ip'] : '');
        if (!RateLimit::hit('visit:ip:' . $ip, 60, 600)) {
            return json_response($response, array('ok' => true, 'counted' => false), 201);
        }
        $result = Visits::record($request, $body);
        if (isset($result['error'])) {
            return json_response($response, array('error' => $result['error']), 422);
        }
        if (!empty($result['counted'])) {
            // Throttled so live dashboards refresh a few seconds after traffic,
            // not once per page view.
            Events::emitThrottled('visit.created', 'visit', '', array(), 4);
        }
        return json_response(
            $response,
            array('ok' => true, 'counted' => !empty($result['counted'])),
            201
        );
    }
}
