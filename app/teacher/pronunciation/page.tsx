import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import PronunciationAccessPanel from '@/components/PronunciationAccessPanel'
import { authOptions } from '@/lib/auth'

export default async function TeacherPronunciationPage() {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== 'TEACHER') redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-3xl font-semibold text-gray-900">Pronunciation course</h1>
        <p className="mt-2 max-w-3xl text-gray-600">
          The lessons are built into the course. This page is for giving free access to former students and friends.
          Each person needs an email that is not already used on the student portal.
        </p>
        <PronunciationAccessPanel />
      </main>
    </div>
  )
}
