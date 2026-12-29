<?php

namespace App\Admin;

use App\Crypto;
use App\Database;
use App\Events;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Contact-form inbox for the admin panel.
 *
 * GET  /api/admin/contact-messages            — list + counts (optional ?status=)
 * POST /api/admin/contact-messages/{id}       — {status: new|read|replied}
 * POST /api/admin/contact-messages/{id}/delete
 */
class ContactController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $params = $request->getQueryParams();
        $status = isset($params['status']) ? (string) $params['status'] : '';
        $where = '';
        $args = array();
        if (in_array($status, array('new', 'read', 'replied'), true)) {
            $where = 'WHERE status = ?';
            $args[] = $status;
        }

        $items = array();
        foreach (Database::all(
            'SELECT id, name, email, subject, message, status, created_at, updated_at
             FROM contact_messages ' . $where . ' ORDER BY created_at DESC, id DESC LIMIT 300',
            $args
        ) as $row) {
            $items[] = array(
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'email' => (string) $row['email'],
                'subject' => (string) $row['subject'],
                'message' => Crypto::decrypt((string) $row['message']),
                'status' => (string) $row['status'],
                'createdAt' => (string) $row['created_at'],
                'updatedAt' => (string) $row['updated_at'],
            );
        }

        $counts = array('all' => 0, 'new' => 0, 'read' => 0, 'replied' => 0);
        foreach (Database::all('SELECT status, COUNT(*) AS c FROM contact_messages GROUP BY status') as $row) {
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
        $row = Database::one('SELECT id FROM contact_messages WHERE id = ?', array($id));
        if (!$row) {
            return json_response($response, array('error' => 'বার্তাটি পাওয়া যায়নি।'), 404);
        }
        $body = (array) $request->getParsedBody();
        $status = isset($body['status']) ? (string) $body['status'] : '';
        if (!in_array($status, array('new', 'read', 'replied'), true)) {
            return json_response($response, array('error' => 'অবস্থা সঠিক নয়।'), 422);
        }
        Database::query(
            'UPDATE contact_messages SET status = ?, updated_at = NOW() WHERE id = ?',
            array($status, $id)
        );
        Events::emit('contact.updated', 'contact', (string) $id, array('id' => $id, 'status' => $status));
        return json_response($response, array('ok' => true, 'id' => $id, 'status' => $status));
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        Database::query('DELETE FROM contact_messages WHERE id = ?', array($id));
        Events::emit('contact.deleted', 'contact', (string) $id, array('id' => $id));
        return json_response($response, array('ok' => true));
    }
}
