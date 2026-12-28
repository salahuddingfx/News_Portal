import { NextResponse, type NextRequest } from 'next/server'

/**
 * Proxies the career application form (multipart, PDF CV) to the PHP CMS
 * (`POST /api/career/apply`). Runs server-side so the visitor IP can be
 * attached for rate limiting and the API host stays hidden from the browser.
 */
const CMS_API = (process.env.CMS_API_URL || '').replace(/\/+$/, '')
const MAX_CV_MB = 5

export async function POST(request: NextRequest) {
  if (!CMS_API) {
    return NextResponse.json(
      { error: 'অনলাইন আবেদন এখন সক্রিয় নেই — ইমেইলে সিভি পাঠান।' },
      { status: 503 }
    )
  }

  let incoming: FormData
  try {
    incoming = await request.formData()
  } catch {
    return NextResponse.json({ error: 'অনুরোধটি সঠিক নয়।' }, { status: 400 })
  }

  const text = (key: string) => {
    const value = incoming.get(key)
    return typeof value === 'string' ? value : ''
  }

  const cv = incoming.get('cv')
  if (!cv || typeof cv === 'string') {
    return NextResponse.json({ error: 'সিভি (PDF) সংযুক্ত করুন।' }, { status: 422 })
  }
  if (cv.size <= 0) {
    return NextResponse.json({ error: 'সিভি (PDF) সংযুক্ত করুন।' }, { status: 422 })
  }
  if (cv.size > MAX_CV_MB * 1024 * 1024) {
    return NextResponse.json(
      { error: `সিভির আকার সর্বোচ্চ ${MAX_CV_MB} MB হতে পারবে।` },
      { status: 422 }
    )
  }
  if (!/\.pdf$/i.test(cv.name || '')) {
    return NextResponse.json({ error: 'শুধু PDF ফরম্যাটের সিভি আপলোড করুন।' }, { status: 422 })
  }

  const h = request.headers
  const forwardedFor = (h.get('x-forwarded-for') || '').split(',')[0].trim()
  const ip = forwardedFor || h.get('x-real-ip') || ''

  const outgoing = new FormData()
  outgoing.append('name', text('name'))
  outgoing.append('email', text('email'))
  outgoing.append('phone', text('phone'))
  outgoing.append('job_title', text('job_title'))
  outgoing.append('cover_letter', text('cover_letter'))
  outgoing.append('website', text('website'))
  outgoing.append('ip', ip)
  outgoing.append('cv', cv, cv.name || 'cv.pdf')

  try {
    const res = await fetch(`${CMS_API}/career/apply`, {
      method: 'POST',
      body: outgoing,
      cache: 'no-store',
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok) {
      return NextResponse.json(
        { error: typeof data.error === 'string' ? data.error : 'আবেদন পাঠানো যায়নি — আবার চেষ্টা করুন।' },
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
