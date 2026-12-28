import { NextResponse, type NextRequest } from 'next/server'

/**
 * Proxies the public contact form to the PHP CMS (`POST /api/contact`).
 * Runs server-side so the visitor IP (from proxy headers) can be attached for
 * rate limiting without exposing the API host to the browser.
 */
const CMS_API = (process.env.CMS_API_URL || '').replace(/\/+$/, '')

export async function POST(request: NextRequest) {
  if (!CMS_API) {
    return NextResponse.json(
      { error: 'যোগাযোগ ফর্ম এখন সক্রিয় নেই — সরাসরি ইমেইল করুন।' },
      { status: 503 }
    )
  }

  let body: Record<string, unknown> = {}
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'অনুরোধটি সঠিক নয়।' }, { status: 400 })
  }

  const h = request.headers
  const forwardedFor = (h.get('x-forwarded-for') || '').split(',')[0].trim()
  const ip = forwardedFor || h.get('x-real-ip') || ''

  const payload = {
    name: typeof body.name === 'string' ? body.name : '',
    email: typeof body.email === 'string' ? body.email : '',
    subject: typeof body.subject === 'string' ? body.subject : '',
    message: typeof body.message === 'string' ? body.message : '',
    website: typeof body.website === 'string' ? body.website : '',
    ip,
  }

  try {
    const res = await fetch(`${CMS_API}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok) {
      return NextResponse.json(
        { error: typeof data.error === 'string' ? data.error : 'বার্তা পাঠানো যায়নি — আবার চেষ্টা করুন।' },
        { status: res.status }
      )
    }
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'সার্ভারের সাথে সংযোগ পাওয়া যায়নি — পরে আবার চেষ্টা করুন।' },
      { status: 502 }
    )
  }
}
