<?php

namespace App\Admin;

use App\Rbac;
use App\Visits;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * GET /api/admin/analytics?days=14 — visitor analytics for the dashboard
 * (totals, daily trend, hot topics/posts, location breakdown).
 * Requires `dashboard.view`.
 */
class AnalyticsController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'dashboard.view')) !== null) {
            return $deny;
        }
        $params = $request->getQueryParams();
        $days = isset($params['days']) ? (int) $params['days'] : 14;
        return json_response($response, Visits::analytics($days));
    }
}
