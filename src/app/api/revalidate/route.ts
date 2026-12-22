import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

export const dynamic = 'force-dynamic'

/**
 * POST /api/revalidate — on-demand ISR revalidation called by the CMS backend
 * (Events::emit) after content/settings mutations. Protected by a shared
 * secret header so the public cannot trigger revalidation storms.
 *
 * Env: REVALIDATE_SECRET (matching SITE_REVALIDATE_SECRET in backend/.env).
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET || ''
  if (!secret) {
    return NextResponse.json(
      { error: 'REVALIDATE_SECRET is not configured on the site.' },
      { status: 503 }
    )
  }
  const provided = request.headers.get('x-revalidate-secret') || ''
  if (provided !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let type = ''
  try {
    const body = (await request.json()) as { type?: unknown }
    if (typeof body?.type === 'string') type = body.type
  } catch {
    /* empty/invalid body is fine — still revalidate */
  }

  // Root layout invalidation refreshes every route (home, article, topic,
  // search, location, team, static pages) on the next request.
  revalidatePath('/', 'layout')

  return NextResponse.json({ revalidated: true, type, at: new Date().toISOString() })
}
