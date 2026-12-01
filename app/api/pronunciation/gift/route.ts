import { NextRequest, NextResponse } from 'next/server'
import { pronunciationSession } from '@/lib/pronunciation-api'
import { giftPronunciationAccess, listGiftedLearners, PRONUNCIATION_NOT_READY } from '@/lib/pronunciation'

export async function GET() {
  try {
    const actor = await pronunciationSession()
    if (!actor || actor.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const learners = await listGiftedLearners()
    return NextResponse.json({ learners })
  } catch (error) {
    if (error instanceof Error && error.message === PRONUNCIATION_NOT_READY) {
      return NextResponse.json(
        { error: 'Learner access is not ready yet. The pronunciation tables still need to be added in Supabase.' },
        { status: 503 }
      )
    }
    const message = error instanceof Error ? error.message : 'Could not load learners'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await pronunciationSession()
    if (!actor || actor.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const body = await request.json()
    const result = await giftPronunciationAccess({
      name: typeof body.name === 'string' ? body.name : '',
      email: typeof body.email === 'string' ? body.email : '',
      teacherId: actor.id,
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
    const message = error instanceof Error ? error.message : 'Could not give access'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
