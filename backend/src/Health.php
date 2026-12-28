<?php

namespace App;

/**
 * API health check: gathers system checks, table row counts and internal
 * endpoint checks. Serves compact JSON for monitors/curl and a styled Bengali
 * status page when opened in a browser.
 */
class Health
{
    /** Collect all health data. */
    public static function data(): array
    {
        $out = array(
            'ok' => false,
            'db' => 'error',
            'uploads' => 'error',
            'storage' => 'error',
            'tables' => 0,
            'rows' => array(),
            'endpoints' => array(),
            'time' => gmdate('c'),
            'php' => PHP_VERSION,
        );

        try {
            Database::value('SELECT 1');
            $out['db'] = 'ok';
            $out['tables'] = (int) Database::value('SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
        } catch (\Throwable $e) {
            $out['db'] = 'error';
        }

        $uploadsDir = __DIR__ . '/../public/uploads';
        $out['uploads'] = (is_dir($uploadsDir) && is_writable($uploadsDir)) ? 'ok' : 'error';
        $storageDir = __DIR__ . '/../storage';
        $out['storage'] = (is_dir($storageDir) && is_writable($storageDir)) ? 'ok' : 'error';

        if ($out['db'] === 'ok') {
            foreach (array('posts', 'categories', 'users', 'roles', 'settings', 'contact_messages', 'job_applications', 'visits') as $table) {
                try {
                    $out['rows'][$table] = (int) Database::value('SELECT COUNT(*) FROM ' . $table);
                } catch (\Throwable $e) {
                    $out['rows'][$table] = null;
                }
            }

            $tests = array(
                array('GET', '/api/posts', 'খবরের তালিকা', function () { return Api::posts(array('per_page' => 1)); }),
                array('GET', '/api/categories', 'ক্যাটাগরি', function () { return Api::categories(); }),
                array('GET', '/api/headlines', 'হেডলাইন', function () { return Api::headlines(1); }),
                array('GET', '/api/settings', 'সাইট সেটিংস', function () { return Settings::all(); }),
            );
            foreach ($tests as $t) {
                $start = microtime(true);
                try {
                    $res = $t[3]();
                    $ok = is_array($res);
                } catch (\Throwable $e) {
                    $ok = false;
                }
                $out['endpoints'][] = array(
                    'method' => $t[0],
                    'path' => $t[1],
                    'label' => $t[2],
                    'ok' => $ok,
                    'status' => $ok ? '200 OK' : 'ব্যর্থ',
                    'ms' => (int) round((microtime(true) - $start) * 1000),
                );
            }
        }

        $endpointsOk = true;
        foreach ($out['endpoints'] as $ep) {
            if (!$ep['ok']) {
                $endpointsOk = false;
            }
        }
        $out['ok'] = ($out['db'] === 'ok' && $out['uploads'] === 'ok' && $out['storage'] === 'ok' && $endpointsOk);

        return $out;
    }

    /** Compact JSON payload (monitors, curl, ?format=json). */
    public static function payload(array $d): array
    {
        return array(
            'status' => $d['ok'] ? 'ok' : 'error',
            'db' => $d['db'],
            'uploads' => $d['uploads'],
            'storage' => $d['storage'],
            'tables' => $d['tables'],
            'time' => $d['time'],
        );
    }

    /** Styled Bengali status page for browsers. */
    public static function html(array $d): string
    {
        $e = function ($v): string {
            return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
        };
        $ok = (bool) $d['ok'];
        $tableLabels = array(
            'posts' => 'খবর',
            'categories' => 'ক্যাটাগরি',
            'users' => 'ব্যবহারকারী',
            'roles' => 'রোল',
            'settings' => 'সেটিংস',
            'contact_messages' => 'যোগাযোগ বার্তা',
            'job_applications' => 'চাকরির আবেদন',
            'visits' => 'ভিজিটর',
        );

        $checkRows = array(
            array('ডাটাবেস সংযোগ', $d['db'] === 'ok', $d['db'] === 'ok' ? 'ঠিক আছে' : 'ব্যর্থ — backend/.env এর DB তথ্য দেখুন'),
            array('uploads ফোল্ডার', $d['uploads'] === 'ok', $d['uploads'] === 'ok' ? 'লেখার অনুমতি আছে' : 'লেখা যাচ্ছে না — CHMOD 755/775 দিন'),
            array('storage ফোল্ডার', $d['storage'] === 'ok', $d['storage'] === 'ok' ? 'লেখার অনুমতি আছে' : 'লেখা যাচ্ছে না — ফোল্ডারটি তৈরি/CHMOD করুন'),
            array('টেবিল সংখ্যা', $d['tables'] >= 12, $d['tables'] . ' টি টেবিল আছে'),
        );

        $html = '<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8">';
        $html .= '<meta name="viewport" content="width=device-width, initial-scale=1">';
        $html .= '<meta name="robots" content="noindex, nofollow">';
        $html .= '<title>API হেলথ — ফোকাস কক্সবাজার</title><style>';
        $html .= <<<'CSS'
:root{--red:#D12026;--dark:#2F343F;--bg:#f2f4f7;--card:#fff;--line:#e4e7ec;--muted:#667085;--ok:#157347;--okbg:#e8f6ee;--bad:#b02a37;--badbg:#fdecee}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:#1f2430;font-family:"SolaimanLipi","Noto Sans Bengali",system-ui,"Segoe UI",Arial,sans-serif;line-height:1.65}
a{color:inherit}
.top{background:var(--dark);color:#fff;padding:22px 20px 24px;border-bottom:4px solid var(--red)}
.top-in{max-width:940px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
.brand{font-size:13px;letter-spacing:.4px;color:#c9ced8;margin:0}
.title{font-size:24px;font-weight:700;margin:2px 0 0}
.top-right{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.state{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;font-size:14px;font-weight:700}
.state.ok{background:rgba(21,115,71,.2);color:#8ce3b4;border:1px solid rgba(140,227,180,.45)}
.state.bad{background:rgba(176,42,55,.25);color:#ffb3ba;border:1px solid rgba(255,179,186,.5)}
.dot{width:9px;height:9px;border-radius:50%;background:currentColor}
.btn{display:inline-block;text-decoration:none;font-size:13px;font-weight:600;padding:7px 13px;border-radius:8px;border:1px solid rgba(255,255,255,.35);color:#fff}
.btn:hover{background:rgba(255,255,255,.12)}
.wrap{max-width:940px;margin:0 auto;padding:20px 16px 40px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
.stat .k{font-size:12px;color:var(--muted);margin:0}
.stat .v{font-size:20px;font-weight:700;margin:3px 0 0}
.stat .v.ok{color:var(--ok)}.stat .v.bad{color:var(--bad)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin-bottom:16px}
h2{font-size:17px;margin:0 0 12px;display:flex;align-items:center;gap:8px}
h2::before{content:"";width:4px;height:18px;border-radius:2px;background:var(--red)}
.tbl-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;font-size:12px;color:var(--muted);font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:10px;border-bottom:1px solid #f0f2f5;vertical-align:top}
tr:last-child td{border-bottom:0}
.pill{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}
.pill.ok{background:var(--okbg);color:var(--ok)}
.pill.bad{background:var(--badbg);color:var(--bad)}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px}
.muted{color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:10px}
.chip{background:#f7f8fa;border:1px solid var(--line);border-radius:10px;padding:9px 14px;font-size:13px;min-width:120px}
.chip b{display:block;font-size:18px;margin-top:2px}
.chip.off b{color:var(--bad)}
.foot{font-size:12px;color:var(--muted);margin:0 2px}
@media(max-width:560px){.title{font-size:20px}.card{padding:15px 14px}}
CSS;
        $html .= '</style></head><body>';

        $html .= '<div class="top"><div class="top-in"><div><p class="brand">The Focus Cox\'s Bazar</p><p class="title">API হেলথ স্ট্যাটাস</p></div><div class="top-right">';
        $html .= '<span class="state ' . ($ok ? 'ok' : 'bad') . '"><span class="dot"></span>' . ($ok ? 'সব ঠিক আছে' : 'সমস্যা আছে') . '</span>';
        $html .= '<a class="btn" href="?format=json">JSON দেখুন</a></div></div></div>';

        $html .= '<div class="wrap">';

        // Summary cards.
        $html .= '<div class="grid">';
        $html .= '<div class="stat"><p class="k">সামগ্রিক অবস্থা</p><p class="v ' . ($ok ? 'ok' : 'bad') . '">' . ($ok ? 'ঠিক আছে' : 'ব্যর্থ') . '</p></div>';
        $html .= '<div class="stat"><p class="k">ডাটাবেস</p><p class="v ' . ($d['db'] === 'ok' ? 'ok' : 'bad') . '">' . ($d['db'] === 'ok' ? 'সংযুক্ত' : 'বিচ্ছিন্ন') . '</p></div>';
        $folderOk = ($d['uploads'] === 'ok' && $d['storage'] === 'ok');
        $html .= '<div class="stat"><p class="k">ফোল্ডার</p><p class="v ' . ($folderOk ? 'ok' : 'bad') . '">' . ($folderOk ? 'লেখা যায়' : 'সমস্যা') . '</p></div>';
        $html .= '<div class="stat"><p class="k">টেবিল</p><p class="v">' . (int) $d['tables'] . '</p></div>';
        $html .= '</div>';

        // System checks.
        $html .= '<div class="card"><h2>সিস্টেম চেক</h2><div class="tbl-wrap"><table><thead><tr><th>আইটেম</th><th>অবস্থা</th><th>বিবরণ</th></tr></thead><tbody>';
        foreach ($checkRows as $r) {
            $html .= '<tr><td>' . $e($r[0]) . '</td><td><span class="pill ' . ($r[1] ? 'ok' : 'bad') . '">' . ($r[1] ? 'ঠিক আছে' : 'ব্যর্থ') . '</span></td><td class="muted">' . $e($r[2]) . '</td></tr>';
        }
        $html .= '</tbody></table></div></div>';

        // Database row counts.
        $html .= '<div class="card"><h2>ডাটাবেস ডাটা</h2><div class="chips">';
        if ($d['rows']) {
            foreach ($d['rows'] as $table => $count) {
                $label = isset($tableLabels[$table]) ? $tableLabels[$table] : $table;
                $missing = $count === null;
                $html .= '<div class="chip' . ($missing ? ' off' : '') . '">' . $e($label) . '<b>' . ($missing ? 'নেই' : number_format((int) $count)) . '</b></div>';
            }
        } else {
            $html .= '<span class="muted">ডাটাবেস সংযোগ না থাকায় দেখানো যাচ্ছে না।</span>';
        }
        $html .= '</div></div>';

        // Endpoint checks.
        $html .= '<div class="card"><h2>API এন্ডপয়েন্ট</h2><div class="tbl-wrap"><table><thead><tr><th>এন্ডপয়েন্ট</th><th>বিবরণ</th><th>স্ট্যাটাস</th><th>সময়</th></tr></thead><tbody>';
        if ($d['endpoints']) {
            foreach ($d['endpoints'] as $ep) {
                $html .= '<tr><td class="mono">' . $e($ep['method'] . ' ' . $ep['path']) . '</td><td>' . $e($ep['label']) . '</td><td><span class="pill ' . ($ep['ok'] ? 'ok' : 'bad') . '">' . $e($ep['status']) . '</span></td><td class="muted">' . (int) $ep['ms'] . ' ms</td></tr>';
            }
        } else {
            $html .= '<tr><td colspan="4" class="muted">ডাটাবেস সংযোগ না থাকায় পরীক্ষা করা যায়নি।</td></tr>';
        }
        $html .= '</tbody></table></div></div>';

        $html .= '<p class="foot">শেষ পরীক্ষা: ' . $e($d['time']) . ' · PHP ' . $e($d['php']) . ' · JSON: <a href="?format=json">?format=json</a></p>';
        $html .= '</div></body></html>';

        return $html;
    }
}
