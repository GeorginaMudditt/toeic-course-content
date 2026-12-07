import { randomBytes } from 'crypto'
import { existsSync, readdirSync } from 'fs'
import path from 'path'
import bcrypt from 'bcryptjs'
import { supabaseServer } from '@/lib/supabase'
import { sendPronunciationAccessEmail, sendPronunciationCertificateEmail } from '@/lib/email'
import {
  buildPronunciationCertificatePdf,
  certificateFileName,
} from '@/lib/pronunciation-certificate'
import { pronunciationCourse } from '@/lib/pronunciation-content'
import { PRONUNCIATION_RECORDING_FILES } from '@/lib/pronunciation-recordings'
import type {
  GiftedLearner,
  PronunciationCourseView,
  PronunciationModuleView,
} from '@/lib/pronunciation-types'

const COMPLETION_RATIO = 0.9
const MAX_DELTA_SECONDS = 15
const MAX_MEDIA_SECONDS = 60 * 60
const MEDIA_ROOT = path.join(process.cwd(), 'pronunciation-media')
const MEDIA_BUCKET = 'pronunciation-media'
const MEDIA_LINK_SECONDS = 60 * 60 * 6

export const PRONUNCIATION_NOT_READY = 'PRONUNCIATION_NOT_READY'

export function createPronunciationId(): string {
  const timestamp = Date.now().toString(36)
  const randomPart = parseInt(randomBytes(6).toString('hex'), 16)
    .toString(36)
    .padStart(12, '0')
    .substring(0, 12)
  return `c${timestamp}${randomPart}`
}

function throwIfMissing(error: { code?: string; message?: string } | null) {
  if (!error) return
  if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
    throw new Error(PRONUNCIATION_NOT_READY)
  }
  throw new Error(error.message || 'Could not reach the course database')
}

function lessonContent() {
  return pronunciationCourse.modules.flatMap((module) => module.lessons)
}

export function pronunciationMediaFileName(input: { lessonId?: string; clipId?: string }): string | null {
  if (input.lessonId) {
    const lesson = lessonContent().find((item) => item.id === input.lessonId)
    return lesson?.videoFile || null
  }
  if (input.clipId) {
    const clip = lessonContent().flatMap((lesson) => lesson.clips).find((item) => item.id === input.clipId)
    if (!clip) return null
    if (clip.audioFile) {
      const explicit = knownMediaFile(clip.audioFile)
      if (explicit) return explicit
    }
    return (
      findNamedMp3File(clip.label) ||
      (clip.spoken ? findNamedMp3File(clip.spoken) : null) ||
      knownMediaFile(recordingFileName(clip.spoken || clip.label))
    )
  }
  return null
}

export function findPronunciationMedia(input: { lessonId?: string; clipId?: string }): string | null {
  const fileName = pronunciationMediaFileName(input)
  if (!fileName) return null
  const full = safeMediaPath(fileName)
  return full && existsSync(full) ? full : null
}

export async function pronunciationMediaUrl(fileName: string): Promise<string | null> {
  const safe = safeMediaPath(fileName)
  if (!safe) return null
  const { data, error } = await supabaseServer.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(fileName, MEDIA_LINK_SECONDS)
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

export function pronunciationAudioForWord(word: string): string | null {
  if (!/^[a-z]+$/i.test(word)) return null
  return findNamedMp3(word)
}

function mediaFileNames(): string[] {
  try {
    const files = readdirSync(MEDIA_ROOT).filter((file) => !file.startsWith('.'))
    if (files.length > 0) return files
  } catch {
    // The live site has no local recordings folder.
  }
  return [...PRONUNCIATION_RECORDING_FILES]
}

function knownMediaFile(fileName: string): string | null {
  return mediaFileNames().find((file) => file.toLowerCase() === fileName.toLowerCase()) || null
}

function findNamedMp3File(name: string): string | null {
  return knownMediaFile(`${name}.mp3`)
}

function recordingFileName(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug ? `${slug}.mp3` : ''
}

function findNamedMp3(name: string): string | null {
  const found = findNamedMp3File(name)
  if (!found) return null
  const full = safeMediaPath(found)
  return full && existsSync(full) ? full : null
}

function safeMediaPath(fileName: string): string | null {
  if (!fileName || fileName.includes('..') || path.isAbsolute(fileName)) return null
  const full = path.resolve(MEDIA_ROOT, fileName)
  if (!full.startsWith(MEDIA_ROOT + path.sep) && full !== MEDIA_ROOT) return null
  return full
}

function wordRecordingNames(): Set<string> {
  return new Set(
    mediaFileNames()
      .filter((file) => file.toLowerCase().endsWith('.mp3'))
      .map((file) => file.slice(0, -4).toLowerCase())
  )
}

function clipReady(
  clip: { label: string; spoken?: string; audioFile: string | null; listed?: boolean },
  names: Set<string>
): boolean {
  const word = (clip.spoken || clip.label).trim().toLowerCase()
  if (word.length > 0 && names.has(word)) return true
  const slug = recordingFileName(clip.spoken || clip.label).replace(/\.mp3$/i, '')
  if (slug && names.has(slug)) return true
  if (!clip.audioFile) return false
  const stem = clip.audioFile.replace(/\.mp3$/i, '').toLowerCase()
  if (names.has(stem)) return true
  return clip.listed !== false
}

function courseShell(): PronunciationCourseView {
  const names = wordRecordingNames()
  const modules: PronunciationModuleView[] = pronunciationCourse.modules.map((module, moduleIndex) => ({
    id: module.id,
    title: module.title,
    summary: module.summary,
    sortOrder: moduleIndex,
    lessons: module.lessons.map((lesson, lessonIndex) => ({
      id: lesson.id,
      title: lesson.title,
      explanationEn: lesson.explanationEn,
      explanationFr: lesson.explanationFr,
      teachingNotes: lesson.teachingNotes,
      resources: lesson.resources,
      diagram: lesson.diagram,
      sortOrder: lessonIndex,
      hasVideo: Boolean(lesson.videoFile),
      hasQuiz: lesson.quiz.length > 0,
      completed: false,
      positionSeconds: 0,
      clips: lesson.clips.map((clip, clipIndex) => ({
        id: clip.id,
        label: clip.label,
        phonetics: clip.phonetics || '',
        focus: clip.focus || '',
        stress: clip.stress || '',
        group: clip.group || '',
        sortOrder: clipIndex,
        hasAudio: clipReady(clip, names),
        completed: false,
        listed: clip.listed !== false,
      })),
      quiz: lesson.quiz.map((question) => ({
        id: question.id,
        focus: question.focus,
        reviewLessonId: question.reviewLessonId,
        reviewTitle: question.reviewTitle,
        spoken: question.spoken,
        answer: question.answer,
        choices: question.choices,
        clipId: question.clipId,
        hasAudio: clipReady(
          { label: question.spoken, spoken: question.spoken, audioFile: question.audioFile, listed: false },
          names
        ),
      })),
      spots: lesson.spots,
    })),
  }))

  return {
    id: pronunciationCourse.id,
    title: pronunciationCourse.title,
    titleFr: pronunciationCourse.titleFr,
    summary: pronunciationCourse.summary,
    summaryFr: pronunciationCourse.summaryFr,
    modules,
    progress: null,
  }
}

export async function loadPronunciationCourse(userId: string | null): Promise<PronunciationCourseView> {
  const course = courseShell()
  if (!userId) return course

  const enrolment = await enrolmentForUser(userId)
  if (!enrolment) return course

  const [{ data: lessonProgress, error: lessonError }, { data: clipProgress, error: clipError }] = await Promise.all([
    supabaseServer
      .from('PronunciationLessonProgress')
      .select('lessonId, positionSeconds, completedAt')
      .eq('enrolmentId', enrolment.id),
    supabaseServer
      .from('PronunciationClipProgress')
      .select('clipId, completedAt')
      .eq('enrolmentId', enrolment.id),
  ])
  throwIfMissing(lessonError)
  throwIfMissing(clipError)

  const doneLessons = new Map((lessonProgress || []).map((row) => [row.lessonId, row]))
  const doneClips = new Set((clipProgress || []).filter((row) => row.completedAt).map((row) => row.clipId))

  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      const saved = doneLessons.get(lesson.id)
      lesson.completed = Boolean(saved?.completedAt)
      lesson.positionSeconds = Number(saved?.positionSeconds) || 0
      for (const clip of lesson.clips) clip.completed = doneClips.has(clip.id)
    }
  }

  const lessons = course.modules.flatMap((module) => module.lessons)
  const requiredLessons = lessons.filter((lesson) => lesson.hasVideo || lesson.hasQuiz)
  const requiredClips = lessons.flatMap((lesson) => lesson.clips).filter((clip) => clip.hasAudio)
  const completedLessons = requiredLessons.filter((lesson) => lesson.completed).length
  const completedClips = requiredClips.filter((clip) => clip.completed).length
  course.progress = {
    requiredLessons: requiredLessons.length,
    completedLessons,
    requiredClips: requiredClips.length,
    completedClips,
    courseCompleted: Boolean(
      enrolment.completedAt &&
        requiredLessons.length > 0 &&
        completedLessons === requiredLessons.length &&
        completedClips === requiredClips.length
    ),
  }
  return course
}

async function enrolmentForUser(userId: string) {
  const { data, error } = await supabaseServer
    .from('PronunciationEnrolment')
    .select('id, completedAt')
    .eq('userId', userId)
    .eq('courseId', pronunciationCourse.id)
    .maybeSingle()
  throwIfMissing(error)
  return data
}

export async function learnerHasAccess(userId: string): Promise<boolean> {
  return Boolean(await enrolmentForUser(userId))
}

export type PronunciationFinishGap = {
  lessonId: string
  title: string
  video: boolean
  clips: number
}

export async function pronunciationFinishStatus(userId: string): Promise<{
  ready: boolean
  missing: PronunciationFinishGap[]
  name: string
  email: string
}> {
  const [{ data: user, error: userError }, course] = await Promise.all([
    supabaseServer.from('User').select('name, email').eq('id', userId).maybeSingle(),
    loadPronunciationCourse(userId),
  ])
  throwIfMissing(userError)
  const missing: PronunciationFinishGap[] = []
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      const video = lesson.hasVideo && !lesson.completed
      const clips = lesson.clips.filter((clip) => clip.listed && clip.hasAudio && !clip.completed).length
      if (video || clips > 0) missing.push({ lessonId: lesson.id, title: lesson.title, video, clips })
    }
  }
  return {
    ready: missing.length === 0,
    missing,
    name: String(user?.name || ''),
    email: String(user?.email || ''),
  }
}

export async function requestPronunciationCertificate(userId: string, name: string, email: string) {
  const status = await pronunciationFinishStatus(userId)
  if (!status.ready) return { error: 'Some recordings still need a tick', status: 400 as const }
  const enrolment = await enrolmentForUser(userId)
  if (!enrolment) return { error: 'You do not have access to this course', status: 403 as const }

  const completedAt = new Date()
  const { error } = await supabaseServer
    .from('PronunciationEnrolment')
    .update({
      certificateName: name,
      certificateEmail: email,
      certificateRequestedAt: completedAt.toISOString(),
    })
    .eq('id', enrolment.id)
  throwIfMissing(error)

  const pdfBytes = await buildPronunciationCertificatePdf({ name, completedAt })
  const emailResult = await sendPronunciationCertificateEmail({
    userEmail: email,
    certificateName: name,
    pdfBytes,
    fileName: certificateFileName(name),
  })
  if (emailResult.error) {
    return {
      error: 'Your details were saved, but the certificate email could not be sent. Please try again in a moment.',
      status: 502 as const,
    }
  }
  return { saved: true, sent: true as const }
}

export async function recordPronunciationProgress(
  userId: string,
  input: {
    kind: 'lesson' | 'clip'
    lessonId?: string
    clipId?: string
    deltaSeconds: number
    positionSeconds: number
    durationSeconds: number
    markComplete?: boolean
  }
) {
  const enrolment = await enrolmentForUser(userId)
  if (!enrolment) return { error: 'You do not have access to this course', status: 403 as const }

  const knownLesson = input.lessonId ? lessonContent().some((lesson) => lesson.id === input.lessonId) : false
  const knownClip = input.clipId
    ? lessonContent().some((lesson) => lesson.clips.some((clip) => clip.id === input.clipId))
    : false
  if (input.kind === 'lesson' && !knownLesson) return { error: 'Lesson not found', status: 400 as const }
  if (input.kind === 'clip' && !knownClip) return { error: 'Practice clip not found', status: 400 as const }

  const now = new Date().toISOString()

  if (input.markComplete && input.lessonId) {
    const quizLesson = lessonContent().find((lesson) => lesson.id === input.lessonId && lesson.quiz.length > 0)
    if (!quizLesson) return { error: 'Lesson not found', status: 400 as const }
    const itemCompleted = await saveLessonProgress(enrolment.id, quizLesson.id, 1, 1, 1, now)
    const courseCompleted = await refreshEnrolmentCompletion(enrolment.id)
    return { courseCompleted, itemCompleted }
  }

  const delta = Number.isFinite(input.deltaSeconds)
    ? Math.min(Math.max(input.deltaSeconds, 0), MAX_DELTA_SECONDS)
    : 0
  const duration = Number.isFinite(input.durationSeconds)
    ? Math.min(Math.max(input.durationSeconds, 0), MAX_MEDIA_SECONDS)
    : 0
  const position = Number.isFinite(input.positionSeconds) ? Math.max(input.positionSeconds, 0) : 0
  let itemCompleted = false

  if (input.kind === 'lesson' && input.lessonId) {
    itemCompleted = await saveLessonProgress(enrolment.id, input.lessonId, delta, position, duration, now)
  } else if (input.clipId) {
    itemCompleted = await saveClipProgress(enrolment.id, input.clipId, delta, duration, now)
  }

  const courseCompleted = await refreshEnrolmentCompletion(enrolment.id)
  return { courseCompleted, itemCompleted }
}

async function saveLessonProgress(
  enrolmentId: string,
  lessonId: string,
  delta: number,
  position: number,
  duration: number,
  now: string
) {
  const { data: existing, error } = await supabaseServer
    .from('PronunciationLessonProgress')
    .select('id, watchedSeconds, durationSeconds, completedAt')
    .eq('enrolmentId', enrolmentId)
    .eq('lessonId', lessonId)
    .maybeSingle()
  throwIfMissing(error)

  const watched = Math.min(MAX_MEDIA_SECONDS, Number(existing?.watchedSeconds || 0) + delta)
  const storedDuration = Math.max(Number(existing?.durationSeconds || 0), duration)
  const itemCompleted =
    Boolean(existing?.completedAt) || (storedDuration >= 0.5 && watched >= storedDuration * COMPLETION_RATIO)
  const row = {
    watchedSeconds: watched,
    positionSeconds: Math.min(position, storedDuration || position),
    durationSeconds: storedDuration,
    completedAt: itemCompleted ? existing?.completedAt || now : null,
    updatedAt: now,
  }
  const write = existing
    ? supabaseServer.from('PronunciationLessonProgress').update(row).eq('id', existing.id)
    : supabaseServer.from('PronunciationLessonProgress').insert({
        id: createPronunciationId(),
        enrolmentId,
        lessonId,
        ...row,
      })
  const { error: writeError } = await write
  throwIfMissing(writeError)
  return itemCompleted
}

async function saveClipProgress(
  enrolmentId: string,
  clipId: string,
  delta: number,
  duration: number,
  now: string
) {
  const { data: existing, error } = await supabaseServer
    .from('PronunciationClipProgress')
    .select('id, playedSeconds, durationSeconds, completedAt')
    .eq('enrolmentId', enrolmentId)
    .eq('clipId', clipId)
    .maybeSingle()
  throwIfMissing(error)

  const played = Math.min(MAX_MEDIA_SECONDS, Number(existing?.playedSeconds || 0) + delta)
  const storedDuration = Math.max(Number(existing?.durationSeconds || 0), duration)
  const itemCompleted =
    Boolean(existing?.completedAt) || (storedDuration >= 0.2 && played >= storedDuration * COMPLETION_RATIO)
  const row = {
    playedSeconds: played,
    durationSeconds: storedDuration,
    completedAt: itemCompleted ? existing?.completedAt || now : null,
    updatedAt: now,
  }
  const write = existing
    ? supabaseServer.from('PronunciationClipProgress').update(row).eq('id', existing.id)
    : supabaseServer.from('PronunciationClipProgress').insert({
        id: createPronunciationId(),
        enrolmentId,
        clipId,
        ...row,
      })
  const { error: writeError } = await write
  throwIfMissing(writeError)
  return itemCompleted
}

async function refreshEnrolmentCompletion(enrolmentId: string): Promise<boolean> {
  const lessons = lessonContent()
  const requiredLessons = lessons.filter((lesson) => lesson.videoFile || lesson.quiz.length > 0)
  const names = wordRecordingNames()
  const requiredClips = lessons.flatMap((lesson) => lesson.clips).filter((clip) => clipReady(clip, names))
  const [{ data: lessonProgress, error: lessonError }, { data: clipProgress, error: clipError }] = await Promise.all([
    supabaseServer.from('PronunciationLessonProgress').select('lessonId, completedAt').eq('enrolmentId', enrolmentId),
    supabaseServer.from('PronunciationClipProgress').select('clipId, completedAt').eq('enrolmentId', enrolmentId),
  ])
  throwIfMissing(lessonError)
  throwIfMissing(clipError)

  const doneLessons = new Set((lessonProgress || []).filter((row) => row.completedAt).map((row) => row.lessonId))
  const doneClips = new Set((clipProgress || []).filter((row) => row.completedAt).map((row) => row.clipId))
  const complete =
    requiredLessons.length > 0 &&
    requiredLessons.every((lesson) => doneLessons.has(lesson.id)) &&
    requiredClips.every((clip) => doneClips.has(clip.id))

  const { data: enrolment, error } = await supabaseServer
    .from('PronunciationEnrolment')
    .select('completedAt')
    .eq('id', enrolmentId)
    .maybeSingle()
  throwIfMissing(error)
  const completedAt = complete ? enrolment?.completedAt || new Date().toISOString() : null
  const { error: updateError } = await supabaseServer
    .from('PronunciationEnrolment')
    .update({ completedAt })
    .eq('id', enrolmentId)
  throwIfMissing(updateError)
  return complete
}

export async function listGiftedLearners(): Promise<GiftedLearner[]> {
  const names = wordRecordingNames()
  const modules = pronunciationCourse.modules.map((module) => {
    const requiredLessons = module.lessons.filter((lesson) => lesson.videoFile || lesson.quiz.length > 0)
    const requiredClips = module.lessons.flatMap((lesson) =>
      lesson.clips.filter((clip) => clip.listed !== false && clipReady(clip, names))
    )
    return {
      moduleId: module.id,
      title: module.title,
      lessonIds: new Set(requiredLessons.map((lesson) => lesson.id)),
      clipIds: new Set(requiredClips.map((clip) => clip.id)),
    }
  })
  const requiredLessonIds = new Set(modules.flatMap((module) => [...module.lessonIds]))
  const requiredClipIds = new Set(modules.flatMap((module) => [...module.clipIds]))

  const { data: enrolments, error } = await supabaseServer
    .from('PronunciationEnrolment')
    .select('id, userId, source, createdAt, completedAt, certificateRequestedAt')
    .eq('courseId', pronunciationCourse.id)
    .order('createdAt', { ascending: false })
  throwIfMissing(error)
  if (!enrolments?.length) return []

  const [{ data: users, error: usersError }, { data: lessonProgress, error: lessonError }, { data: clipProgress, error: clipError }] =
    await Promise.all([
      supabaseServer.from('User').select('id, name, email, role').in('id', enrolments.map((row) => row.userId)),
      supabaseServer
        .from('PronunciationLessonProgress')
        .select('enrolmentId, lessonId, watchedSeconds, completedAt, updatedAt')
        .in('enrolmentId', enrolments.map((row) => row.id)),
      supabaseServer
        .from('PronunciationClipProgress')
        .select('enrolmentId, clipId, playedSeconds, completedAt, updatedAt')
        .in('enrolmentId', enrolments.map((row) => row.id)),
    ])
  throwIfMissing(usersError)
  throwIfMissing(lessonError)
  throwIfMissing(clipError)

  const userById = new Map((users || []).map((user) => [user.id, user]))
  return enrolments
    .map((enrolment) => {
      const user = userById.get(enrolment.userId)
      if (!user || user.role !== 'LEARNER') return null

      const lessonRows = (lessonProgress || []).filter((row) => row.enrolmentId === enrolment.id)
      const clipRows = (clipProgress || []).filter((row) => row.enrolmentId === enrolment.id)

      const moduleStats = modules.map((module) => {
        const moduleLessons = lessonRows.filter((row) => module.lessonIds.has(row.lessonId))
        const moduleClips = clipRows.filter((row) => module.clipIds.has(row.clipId))
        const watchedSeconds =
          moduleLessons.reduce((sum, row) => sum + Number(row.watchedSeconds || 0), 0) +
          moduleClips.reduce((sum, row) => sum + Number(row.playedSeconds || 0), 0)
        return {
          moduleId: module.moduleId,
          title: module.title,
          completedLessons: moduleLessons.filter((row) => row.completedAt).length,
          requiredLessons: module.lessonIds.size,
          completedClips: moduleClips.filter((row) => row.completedAt).length,
          requiredClips: module.clipIds.size,
          watchedSeconds,
        }
      })

      const activityTimes = [
        ...lessonRows.map((row) => row.updatedAt || row.completedAt),
        ...clipRows.map((row) => row.updatedAt || row.completedAt),
        enrolment.certificateRequestedAt,
      ].filter((value): value is string => Boolean(value))

      return {
        enrolmentId: enrolment.id,
        name: user.name,
        email: user.email,
        invitedAt: enrolment.createdAt,
        source: String(enrolment.source || 'GIFT'),
        completedLessons: lessonRows.filter(
          (row) => row.completedAt && requiredLessonIds.has(row.lessonId)
        ).length,
        requiredLessons: requiredLessonIds.size,
        completedClips: clipRows.filter((row) => row.completedAt && requiredClipIds.has(row.clipId)).length,
        requiredClips: requiredClipIds.size,
        watchedSeconds: moduleStats.reduce((sum, module) => sum + module.watchedSeconds, 0),
        courseCompleted: Boolean(enrolment.completedAt),
        certificateRequestedAt: enrolment.certificateRequestedAt || null,
        lastActivityAt: activityTimes.sort().at(-1) || null,
        modules: moduleStats,
      }
    })
    .filter((learner): learner is GiftedLearner => learner !== null)
}

export async function giftPronunciationAccess(input: {
  name: string
  email: string
  teacherId: string | null
  source?: 'GIFT' | 'TEST'
}) {
  const name = input.name.trim()
  const email = input.email.toLowerCase().trim()
  if (!name || !email || !email.includes('@')) {
    return { error: 'Enter a name and an email address', status: 400 as const }
  }

  const { data: existing, error: existingError } = await supabaseServer
    .from('User')
    .select('id, role, name')
    .eq('email', email)
  throwIfMissing(existingError)

  const learner = (existing || []).find((user) => user.role === 'LEARNER')
  if (learner) {
    await ensurePronunciationEnrolment(learner.id, input.teacherId, input.source ?? 'GIFT')
    const emailResult = await sendPronunciationAccessEmail({
      userEmail: email,
      userName: learner.name || name,
      kind: 'signin',
    })
    return {
      alreadyHadAccess: true,
      emailWarning: emailResult.error
        ? 'This course login already exists, but the email could not be sent. Ask them to open the pronunciation sign-in page.'
        : null,
    }
  }

  const now = new Date().toISOString()
  const userId = createPronunciationId()
  const resetToken = randomBytes(32).toString('hex')
  const { error: userError } = await supabaseServer.from('User').insert({
    id: userId,
    name,
    email,
    password: await bcrypt.hash(randomBytes(24).toString('hex'), 10),
    role: 'LEARNER',
    resetToken,
    resetTokenExpiry: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: now,
    updatedAt: now,
  })
  if (userError?.code === '23505') {
    return {
      error:
        'This email already has a login. A separate pronunciation password needs the latest database change before it can be created.',
      status: 409 as const,
    }
  }
  throwIfMissing(userError)

  await ensurePronunciationEnrolment(userId, input.teacherId, input.source ?? 'GIFT')

  const emailResult = await sendPronunciationAccessEmail({
    userEmail: email,
    userName: name,
    kind: 'welcome',
    resetToken,
  })
  return {
    alreadyHadAccess: false,
    emailWarning: emailResult.error
      ? 'The account was created, but the email could not be sent. Ask them to use Forgotten password on the pronunciation sign-in page.'
      : null,
  }
}

async function ensurePronunciationEnrolment(
  userId: string,
  teacherId: string | null,
  source: 'GIFT' | 'TEST'
) {
  const existing = await enrolmentForUser(userId)
  if (existing) return
  const { error } = await supabaseServer.from('PronunciationEnrolment').insert({
    id: createPronunciationId(),
    userId,
    courseId: pronunciationCourse.id,
    source,
    giftedById: teacherId,
    createdAt: new Date().toISOString(),
  })
  if (error?.code === '23505') return
  throwIfMissing(error)
}
