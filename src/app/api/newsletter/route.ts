import { NextResponse, type NextRequest } from 'next/server'

/**
 * Proxies the public newsletter signup form to the PHP CMS
 * (`POST /api/newsletter/subscribe`), attaching visitor IP for rate limiting.
 */
const CMS_API = (process.env.CMS_API_URL || '').replace(/\/+$/, '')

export async function POST(request: NextRequest) {
  if (!CMS_API) {
    return NextResponse.json(
      { error: 'নিউজলেটার সেবা এখন সক্রিয় নেই।' },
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
    email: typeof body.email === 'string' ? body.email : '',
    name: typeof body.name === 'string' ? body.name : '',
    website: typeof body.website === 'string' ? body.website : '',
    ip,
  }

  try {
    const res = await fetch(`${CMS_API}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok) {
      return NextResponse.json(
        { error: typeof data.error === 'string' ? data.error : 'সাবস্ক্রাইব করা যায়নি — আবার চেষ্টা করুন।' },
        { status: res.status }
      )
    }
    return NextResponse.json({ ok: true, already: Boolean(data.already) }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'সার্ভারের সাথে সংযোগ পাওয়া যায়নি — পরে আবার চেষ্টা করুন।' },
      { status: 502 }
    )
  }
}
