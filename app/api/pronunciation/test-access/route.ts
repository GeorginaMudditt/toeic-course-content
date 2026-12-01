import { createHash, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { giftPronunciationAccess, PRONUNCIATION_NOT_READY } from '@/lib/pronunciation'

function sameSecret(input: string, expected: string): boolean {
  const left = createHash('sha256').update(input).digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right)
}

export async function POST(request: NextRequest) {
  try {
    const expected = process.env.PRON_TEST_SECRET
    const provided = request.headers.get('x-pron-test-secret') || ''
    if (!expected || !provided || !sameSecret(provided, expected)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const result = await giftPronunciationAccess({
      name: typeof body.name === 'string' ? body.name : '',
      email: typeof body.email === 'string' ? body.email : '',
      teacherId: null,
      source: 'TEST',
    })
    if ('error' in result && result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof Error && error.message === PRONUNCIATION_NOT_READY) {
      return NextResponse.json(
        { error: 'Learner access is not ready yet. The pronunciation tables still need to be added in Supabase.' },
        { status: 503 }
      )
    }
    const message = error instanceof Error ? error.message : 'Could not open the course'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
