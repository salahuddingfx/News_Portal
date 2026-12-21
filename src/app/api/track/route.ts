import { NextResponse, type NextRequest } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_API = (process.env.CMS_API_URL || '').replace(/\/+$/, '')

function decodeHeader(value: string): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/**
 * POST /api/track — receives a page-view beacon from the browser, attaches
 * edge geo headers (Vercel: x-vercel-ip-*) + visitor IP, and forwards it to
 * the PHP backend's `POST /api/visits`. Silent no-op when CMS_API_URL is unset.
 */
export async function POST(request: NextRequest) {
  if (!CMS_API) return NextResponse.json({ ok: true, skipped: true })

  let body: Record<string, unknown> = {}
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    /* empty/invalid body */
  }

  const path = typeof body.path === 'string' ? body.path : ''
  if (!path.startsWith('/') || path.startsWith('/api/')) {
    return NextResponse.json({ ok: false, error: 'invalid path' }, { status: 400 })
  }

  const h = request.headers
  const forwardedFor = (h.get('x-forwarded-for') || '').split(',')[0].trim()
  const ip = forwardedFor || h.get('x-real-ip') || ''

  const payload = {
    path,
    referrer: typeof body.referrer === 'string' ? body.referrer : '',
    ip,
    country: h.get('x-vercel-ip-country') || h.get('cf-ipcountry') || '',
    region: decodeHeader(h.get('x-vercel-ip-country-region') || ''),
    city: decodeHeader(h.get('x-vercel-ip-city') || ''),
  }

  try {
    const res = await fetch(`${CMS_API}/visits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    return NextResponse.json({ ok: res.ok }, { status: 202 })
  } catch {
    // Backend unreachable — swallow so analytics never affects the visitor.
    return NextResponse.json({ ok: true, queued: false }, { status: 202 })
  }
}
