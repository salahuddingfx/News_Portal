<?php

namespace App\Admin;

use App\Crypto;
use App\Database;
use App\Events;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Career job applications inbox for the admin panel.
 *
 * GET  /api/admin/applications              — list + counts (optional ?status=)
 * POST /api/admin/applications/{id}         — {status: new|reviewed|shortlisted|rejected}
 * GET  /api/admin/applications/{id}/cv      — download the CV (PDF, admin only)
 * POST /api/admin/applications/{id}/delete  — delete the row + stored CV
 */
class ApplicationController
{
    const STATUSES = array('new', 'reviewed', 'shortlisted', 'rejected');

    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $params = $request->getQueryParams();
        $status = isset($params['status']) ? (string) $params['status'] : '';
        $where = '';
        $args = array();
        if (in_array($status, self::STATUSES, true)) {
            $where = 'WHERE status = ?';
            $args[] = $status;
        }

        $items = array();
        foreach (Database::all(
            'SELECT id, job_title, name, email, phone, cover_letter, cv_name, cv_size, status, created_at, updated_at
             FROM job_applications ' . $where . ' ORDER BY created_at DESC, id DESC LIMIT 300',
            $args
        ) as $row) {
            $items[] = array(
                'id' => (int) $row['id'],
                'jobTitle' => (string) $row['job_title'],
                'name' => (string) $row['name'],
                'email' => (string) $row['email'],
                'phone' => (string) $row['phone'],
                'coverLetter' => Crypto::decrypt((string) $row['cover_letter']),
                'cvName' => (string) $row['cv_name'],
                'cvSize' => (int) $row['cv_size'],
                'hasCv' => true,
                'status' => (string) $row['status'],
                'createdAt' => (string) $row['created_at'],
                'updatedAt' => (string) $row['updated_at'],
            );
        }

        $counts = array('all' => 0, 'new' => 0, 'reviewed' => 0, 'shortlisted' => 0, 'rejected' => 0);
        foreach (Database::all('SELECT status, COUNT(*) AS c FROM job_applications GROUP BY status') as $row) {
            $key = (string) $row['status'];
            if (array_key_exists($key, $counts)) {
                $counts[$key] = (int) $row['c'];
            }
            $counts['all'] += (int) $row['c'];
        }

        return json_response($response, array('items' => $items, 'counts' => $counts));
    }

    public function update(Request $request, Response $response, array $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $row = Database::one('SELECT id FROM job_applications WHERE id = ?', array($id));
        if (!$row) {
            return json_response($response, array('error' => 'আবেদনটি পাওয়া যায়নি।'), 404);
        }
        $body = (array) $request->getParsedBody();
        $status = isset($body['status']) ? (string) $body['status'] : '';
        if (!in_array($status, self::STATUSES, true)) {
            return json_response($response, array('error' => 'অবস্থা সঠিক নয়।'), 422);
        }
        Database::query(
            'UPDATE job_applications SET status = ?, updated_at = NOW() WHERE id = ?',
            array($status, $id)
        );
        Events::emit('contact.application.updated', 'application', (string) $id, array('id' => $id, 'status' => $status));
        return json_response($response, array('ok' => true, 'id' => $id, 'status' => $status));
    }

    public function downloadCv(Request $request, Response $response, array $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $row = Database::one('SELECT id, cv_path, cv_name FROM job_applications WHERE id = ?', array($id));
        if (!$row) {
            return json_response($response, array('error' => 'আবেদনটি পাওয়া যায়নি।'), 404);
        }
        $base = realpath(__DIR__ . '/../../storage/cvs');
        $relative = str_replace('\\', '/', (string) $row['cv_path']);
        $full = $base ? realpath($base . '/' . $relative) : false;
        if (!$base || !$full || strpos($full, $base . DIRECTORY_SEPARATOR) !== 0 || !is_file($full)) {
            return json_response($response, array('error' => 'সিভি ফাইলটি পাওয়া যায়নি।'), 404);
        }

        $safeName = preg_replace('/[^A-Za-z0-9._ -]+/', '_', (string) $row['cv_name']);
        if ($safeName === '' || strtolower(pathinfo($safeName, PATHINFO_EXTENSION)) !== 'pdf') {
            $safeName = 'cv-' . $id . '.pdf';
        }
        $data = (string) file_get_contents($full);
        $response->getBody()->write($data);
        return $response
            ->withHeader('Content-Type', 'application/pdf')
            ->withHeader('Content-Length', (string) strlen($data))
            ->withHeader('Content-Disposition', 'attachment; filename="' . $safeName . '"')
            ->withHeader('X-Content-Type-Options', 'nosniff')
            ->withHeader('Cache-Control', 'no-store');
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $row = Database::one('SELECT id, cv_path FROM job_applications WHERE id = ?', array($id));
        if ($row) {
            $base = realpath(__DIR__ . '/../../storage/cvs');
            $relative = str_replace('\\', '/', (string) $row['cv_path']);
            $full = $base ? realpath($base . '/' . $relative) : false;
            if ($base && $full && strpos($full, $base . DIRECTORY_SEPARATOR) === 0 && is_file($full)) {
                @unlink($full);
            }
            Database::query('DELETE FROM job_applications WHERE id = ?', array($id));
        }
        Events::emit('contact.application.deleted', 'application', (string) $id, array('id' => $id));
        return json_response($response, array('ok' => true));
    }
}
