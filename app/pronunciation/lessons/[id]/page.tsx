import { getServerSession } from 'next-auth'
import { notFound, redirect } from 'next/navigation'
import PronunciationHeader from '@/components/PronunciationHeader'
import PronunciationLessonPlayer from '@/components/PronunciationLessonPlayer'
import { authOptions } from '@/lib/auth'
import { learnerHasAccess, loadPronunciationCourse, PRONUNCIATION_NOT_READY } from '@/lib/pronunciation'

export default async function PronunciationLessonPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/pronunciation/login')

  const preview = session.user.role === 'TEACHER'
  if (!preview && session.user.role !== 'LEARNER') redirect('/dashboard-redirect')
  let course
  try {
    if (!preview && !(await learnerHasAccess(session.user.id))) redirect('/pronunciation/login')
    course = await loadPronunciationCourse(preview ? null : session.user.id)
  } catch (error) {
    if (error instanceof Error && error.message === PRONUNCIATION_NOT_READY) redirect('/pronunciation')
    throw error
  }
  const lessons = course.modules.flatMap((module) => module.lessons)
  const index = lessons.findIndex((lesson) => lesson.id === params.id)
  if (index < 0) notFound()

  return (
    <div>
      <PronunciationHeader preview={preview} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <PronunciationLessonPlayer
          key={lessons[index].id}
          lesson={lessons[index]}
          nextLessonId={lessons[index + 1]?.id || null}
          preview={preview}
          learnerName={session.user.name || ''}
          learnerEmail={session.user.email || ''}
        />
      </main>
    </div>
  )
}
