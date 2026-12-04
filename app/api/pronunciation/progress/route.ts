import { NextRequest, NextResponse } from 'next/server'
import { pronunciationSession } from '@/lib/pronunciation-api'
import { recordPronunciationProgress } from '@/lib/pronunciation'

export async function POST(request: NextRequest) {
  try {
    const actor = await pronunciationSession()
    if (!actor || actor.role !== 'LEARNER') {
      return NextResponse.json({ error: 'Only a learner can save progress' }, { status: 403 })
    }
    const body = await request.json()
    const kind = body.kind === 'clip' ? 'clip' : body.kind === 'lesson' ? 'lesson' : null
    if (!kind) return NextResponse.json({ error: 'Invalid progress update' }, { status: 400 })

    const result = await recordPronunciationProgress(actor.id, {
      kind,
      lessonId: typeof body.lessonId === 'string' ? body.lessonId : undefined,
      clipId: typeof body.clipId === 'string' ? body.clipId : undefined,
      deltaSeconds: Number(body.deltaSeconds),
      positionSeconds: Number(body.positionSeconds),
      durationSeconds: Number(body.durationSeconds),
      markComplete: body.markComplete === true,
    })
    if ('error' in result && result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not save progress'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
