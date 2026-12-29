<?php

namespace App\Admin;

use App\Config;
use App\Database;
use App\Events;
use App\Mailer;
use App\Newsletter;
use App\Rbac;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

/**
 * Newsletter management + update broadcast for the admin panel.
 *
 * GET  /api/admin/newsletter            — list subscribers + counts
 * POST /api/admin/newsletter/send       — send news update to active subscribers
 * POST /api/admin/newsletter/{id}/delete
 */
class NewsletterController
{
    public function index(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $params = $request->getQueryParams();
        $status = isset($params['status']) ? (string) $params['status'] : '';
        $q = trim(isset($params['q']) ? (string) $params['q'] : '');

        $where = array();
        $args = array();
        if (in_array($status, array('active', 'unsubscribed'), true)) {
            $where[] = 'status = ?';
            $args[] = $status;
        }
        if ($q !== '') {
            $where[] = '(email LIKE ? OR name LIKE ?)';
            $args[] = '%' . $q . '%';
            $args[] = '%' . $q . '%';
        }
        $sqlWhere = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

        $items = array();
        foreach (Database::all(
            'SELECT id, email, name, status, created_at, updated_at
             FROM newsletter_subscribers ' . $sqlWhere . ' ORDER BY created_at DESC, id DESC LIMIT 500',
            $args
        ) as $row) {
            $items[] = array(
                'id' => (int) $row['id'],
                'email' => (string) $row['email'],
                'name' => (string) $row['name'],
                'status' => (string) $row['status'],
                'createdAt' => (string) $row['created_at'],
                'updatedAt' => (string) $row['updated_at'],
            );
        }

        $counts = array('all' => 0, 'active' => 0, 'unsubscribed' => 0);
        foreach (Database::all('SELECT status, COUNT(*) AS c FROM newsletter_subscribers GROUP BY status') as $row) {
            $key = (string) $row['status'];
            if (array_key_exists($key, $counts)) {
                $counts[$key] = (int) $row['c'];
            }
            $counts['all'] += (int) $row['c'];
        }

        return \json_response($response, array(
            'items' => $items,
            'counts' => $counts,
        ));
    }

    public function send(Request $request, Response $response): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $body = $request->getParsedBody();
        if (!is_array($body)) {
            $body = array();
        }

        $subject = trim(isset($body['subject']) ? (string) $body['subject'] : '');
        $intro = trim(isset($body['intro']) ? (string) $body['intro'] : '');
        $rawIds = isset($body['postIds']) && is_array($body['postIds']) ? $body['postIds'] : array();

        if (mb_strlen($subject, 'UTF-8') < 3) {
            return \json_response($response, array('error' => 'নিউজলেটারের শিরোনাম অন্তত ৩ অক্ষরের হতে হবে।'), 422);
        }

        $postIds = array();
        foreach ($rawIds as $pid) {
            $id = (int) $pid;
            if ($id > 0 && !in_array($id, $postIds, true)) {
                $postIds[] = $id;
            }
        }
        $postIds = array_slice($postIds, 0, 12);

        $siteUrl = rtrim((string) Config::get('SITE_URL', 'https://focuscoxsbazar.com'), '/');
        $posts = array();
        if ($postIds) {
            $placeholders = implode(',', array_fill(0, count($postIds), '?'));
            $rows = Database::all(
                "SELECT id, wp_id, title, excerpt, content FROM posts WHERE status = 'publish' AND id IN ({$placeholders})",
                $postIds
            );
            $byId = array();
            foreach ($rows as $row) {
                $byId[(int) $row['id']] = $row;
            }
            foreach ($postIds as $pid) {
                if (!isset($byId[$pid])) {
                    continue;
                }
                $row = $byId[$pid];
                $publicId = $row['wp_id'] !== null ? (int) $row['wp_id'] : (int) $row['id'];
                $excerpt = trim(strip_tags((string) ($row['excerpt'] ?: $row['content'])));
                if (mb_strlen($excerpt, 'UTF-8') > 160) {
                    $excerpt = mb_substr($excerpt, 0, 157, 'UTF-8') . '…';
                }
                $posts[] = array(
                    'title' => (string) $row['title'],
                    'excerpt' => $excerpt,
                    'url' => $siteUrl . '/article/' . $publicId,
                );
            }
        }

        if ($intro === '' && empty($posts)) {
            return \json_response($response, array('error' => 'কমপক্ষে একটি ভূমিকা বার্তা লিখুন অথবা একটি খবর নির্বাচন করুন।'), 422);
        }

        $subscribers = Database::all(
            "SELECT id, email, name, unsubscribe_token FROM newsletter_subscribers WHERE status = 'active' ORDER BY id ASC"
        );
        if (empty($subscribers)) {
            return \json_response($response, array('error' => 'কোনো সক্রিয় সাবস্ক্রাইবার নেই।'), 422);
        }

        $sent = 0;
        $failed = 0;
        foreach ($subscribers as $sub) {
            $token = (string) $sub['unsubscribe_token'];
            if ($token === '') {
                $token = bin2hex(random_bytes(24));
                Database::query('UPDATE newsletter_subscribers SET unsubscribe_token = ? WHERE id = ?', array($token, (int) $sub['id']));
            }
            $unsubUrl = Newsletter::unsubscribeUrl($token);
            try {
                $ok = Mailer::sendNewsletterUpdate(
                    (string) $sub['email'],
                    (string) $sub['name'],
                    $subject,
                    $intro,
                    $posts,
                    $unsubUrl
                );
                if ($ok) {
                    $sent++;
                } else {
                    $failed++;
                }
            } catch (\Throwable $e) {
                $failed++;
                error_log('Newsletter send failed for ' . $sub['email'] . ': ' . $e->getMessage());
            }
        }

        return \json_response($response, array(
            'ok' => true,
            'sent' => $sent,
            'failed' => $failed,
            'total' => count($subscribers),
        ));
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        if (($deny = Rbac::deny($request, $response, 'contact.manage')) !== null) {
            return $deny;
        }
        $id = (int) $args['id'];
        $row = Database::one('SELECT id FROM newsletter_subscribers WHERE id = ?', array($id));
        if (!$row) {
            return \json_response($response, array('error' => 'সাবস্ক্রাইবার পাওয়া যায়নি।'), 404);
        }
        Database::query('DELETE FROM newsletter_subscribers WHERE id = ?', array($id));
        Events::emit('newsletter.deleted', 'newsletter', (string) $id);
        return \json_response($response, array('ok' => true));
    }
}
