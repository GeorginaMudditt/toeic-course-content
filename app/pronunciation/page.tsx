import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import PronunciationHeader from '@/components/PronunciationHeader'
import PronunciationIntro from '@/components/PronunciationIntro'
import { authOptions } from '@/lib/auth'
import { learnerHasAccess, loadPronunciationCourse, PRONUNCIATION_NOT_READY } from '@/lib/pronunciation'
import type { PronunciationLessonView, PronunciationModuleView } from '@/lib/pronunciation-types'

export default async function PronunciationHomePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/login')

  const preview = session.user.role === 'TEACHER'
  if (!preview && session.user.role !== 'LEARNER') redirect('/dashboard-redirect')

  let course
  try {
    if (!preview && !(await learnerHasAccess(session.user.id))) redirect('/login')
    course = await loadPronunciationCourse(preview ? null : session.user.id)
  } catch (error) {
    if (error instanceof Error && error.message === PRONUNCIATION_NOT_READY) {
      return (
        <div>
          <PronunciationHeader preview={preview} />
          <main className="mx-auto max-w-3xl px-4 py-8">
            <h1 className="text-3xl font-semibold text-gray-900">English Pronunciation</h1>
            <p className="mt-3 text-gray-700">
              The course pages are ready. Learner logins still need the pronunciation tables in Supabase before someone can sign in and save progress.
            </p>
          </main>
        </div>
      )
    }
    throw error
  }
  const progress = course.progress
  const required = progress ? progress.requiredLessons + progress.requiredClips : 0
  const done = progress ? progress.completedLessons + progress.completedClips : 0

  return (
    <div>
      <PronunciationHeader preview={preview} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        {preview ? (
          <p className="mb-6 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This is a preview. Learner progress is not saved while you are signed in as the teacher.
          </p>
        ) : null}
        <PronunciationIntro title={course.title} />

        {progress && required > 0 ? (
          <p className="mt-4 text-sm text-gray-600">
            {done} of {required} required recordings finished
            {progress.courseCompleted
              ? '. You have finished the course. The French certificate of completion will be added when the wording is ready.'
              : '. Watch every video and listen to every practice clip to finish the course.'}
          </p>
        ) : null}

        {course.modules.length === 0 ? (
          <p className="mt-8 text-gray-600">Lessons will appear here as the course is built.</p>
        ) : (
          <div className="mt-8 space-y-8">
            {course.modules.map((module, moduleIndex) => (
              <section key={module.id}>
                <h2 className="flex items-center gap-2 text-xl font-semibold text-gray-900">
                  <span>
                    {moduleIndex + 1}. {module.title}
                  </span>
                  {moduleIsFinished(module) ? <FinishedMark label="Module finished" /> : null}
                </h2>
                {module.summary ? <p className="mt-1 text-sm text-gray-600">{module.summary}</p> : null}
                <ul className="mt-3 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
                  {module.lessons.map((lesson) => (
                    <li key={lesson.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="flex items-center gap-2 font-medium text-gray-900">
                          {lessonIsFinished(lesson) ? <FinishedMark label="Lesson finished" /> : null}
                          <span>{lesson.title}</span>
                        </p>
                        <p className="text-sm text-gray-500">
                          {lesson.completed ? 'Video watched' : lesson.hasVideo ? 'Video ready' : 'Video to be added'}
                          {lessonClipSummary(lesson, preview)}
                        </p>
                      </div>
                      <Link
                        href={`/pronunciation/lessons/${lesson.id}`}
                        className="shrink-0 text-sm font-medium text-[#38438f] hover:underline"
                      >
                        Open
                      </Link>
                    </li>
                  ))}
                  {module.lessons.length === 0 ? (
                    <li className="px-4 py-3 text-sm text-gray-500">No lessons in this module yet.</li>
                  ) : null}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function lessonClipSummary(lesson: PronunciationLessonView, preview: boolean): string {
  if (lesson.clips.length === 0) return ''
  const ready = lesson.clips.filter((clip) => clip.hasAudio)
  if (ready.length === 0) return ` · ${lesson.clips.length} practice recordings`
  if (preview) {
    return ` · ${ready.length} recordings ready`
  }
  const heard = ready.filter((clip) => clip.completed).length
  return ` · ${heard} of ${ready.length} recordings`
}

function lessonIsFinished(lesson: PronunciationLessonView): boolean {
  const requiredClips = lesson.clips.filter((clip) => clip.hasAudio)
  const hasRequired = lesson.hasVideo || requiredClips.length > 0
  const videoDone = !lesson.hasVideo || lesson.completed
  const clipsDone = requiredClips.every((clip) => clip.completed)
  return hasRequired && videoDone && clipsDone
}

function moduleIsFinished(module: PronunciationModuleView): boolean {
  const requiredLessons = module.lessons.filter(
    (lesson) => lesson.hasVideo || lesson.clips.some((clip) => clip.hasAudio)
  )
  return requiredLessons.length > 0 && requiredLessons.every(lessonIsFinished)
}

function FinishedMark({ label }: { label: string }) {
  return (
    <span
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-700 text-white"
      role="img"
      aria-label={label}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none">
        <path d="M2.5 6.2 4.8 8.5 9.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
