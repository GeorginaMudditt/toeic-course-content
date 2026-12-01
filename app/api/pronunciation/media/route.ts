import { createReadStream } from 'fs'
import { stat } from 'fs/promises'
import { Readable } from 'stream'
import { NextRequest, NextResponse } from 'next/server'
import { pronunciationSession } from '@/lib/pronunciation-api'
import { findPronunciationMedia, learnerHasAccess, pronunciationMediaFileName, pronunciationMediaUrl } from '@/lib/pronunciation'

const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.aac': 'audio/aac',
}

export async function GET(request: NextRequest) {
  const actor = await pronunciationSession()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (actor.role === 'LEARNER') {
    if (!(await learnerHasAccess(actor.id))) {
      return NextResponse.json({ error: 'You do not have access to this course' }, { status: 403 })
    }
  } else if (actor.role !== 'TEACHER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const lessonId = request.nextUrl.searchParams.get('lessonId') || undefined
  const clipId = request.nextUrl.searchParams.get('clipId') || undefined
  const requested = { lessonId, clipId }
  const filePath = findPronunciationMedia(requested)
  if (!filePath) {
    const fileName = pronunciationMediaFileName(requested)
    const url = fileName ? await pronunciationMediaUrl(fileName) : null
    if (!url) return NextResponse.json({ error: 'This recording is not ready yet' }, { status: 404 })
    return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'private, no-store' } })
  }

  let size = 0
  try {
    size = (await stat(filePath)).size
  } catch {
    return NextResponse.json({ error: 'This recording is not ready yet' }, { status: 404 })
  }

  const contentType = TYPES[filePath.slice(filePath.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream'
  const range = request.headers.get('range')
  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range)
    const start = match ? Number(match[1]) : 0
    const end = match?.[2] ? Number(match[2]) : size - 1
    if (start >= size || end < start) {
      return new NextResponse(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    }
    const stream = createReadStream(filePath, { start, end })
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, no-store',
      },
    })
  }

  const stream = createReadStream(filePath)
  return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(size),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, no-store',
    },
  })
}
