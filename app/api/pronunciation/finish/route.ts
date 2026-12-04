import { NextRequest, NextResponse } from 'next/server'
import { pronunciationSession } from '@/lib/pronunciation-api'
import { pronunciationFinishStatus, requestPronunciationCertificate } from '@/lib/pronunciation'

function cleanName(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, 120) : ''
}

function cleanEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase().slice(0, 200) : ''
}

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function GET() {
  try {
    const actor = await pronunciationSession()
    if (!actor || actor.role !== 'LEARNER') {
      return NextResponse.json({ error: 'Only a learner can finish the course' }, { status: 403 })
    }
    const status = await pronunciationFinishStatus(actor.id)
    return NextResponse.json(status)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not check the course'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await pronunciationSession()
    if (!actor || actor.role !== 'LEARNER') {
      return NextResponse.json({ error: 'Only a learner can finish the course' }, { status: 403 })
    }
    const body = await request.json()
    const name = cleanName(body.name)
    const email = cleanEmail(body.email)
    if (!name) return NextResponse.json({ error: 'Enter the name for the certificate' }, { status: 400 })
    if (!validEmail(email)) return NextResponse.json({ error: 'Enter the email address for the certificate' }, { status: 400 })
    const result = await requestPronunciationCertificate(actor.id, name, email)
    if ('error' in result && result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not confirm the certificate'
    const ready = /certificateName|schema cache|column/i.test(message)
      ? 'The certificate details are not ready to save yet.'
      : message
    return NextResponse.json({ error: ready }, { status: 500 })
  }
}
