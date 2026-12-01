import PronunciationIntro from '@/components/PronunciationIntro'
import { pronunciationCourse } from '@/lib/pronunciation-content'

export default function PronunciationEntrance({
  children,
  bookmark,
}: {
  children: React.ReactNode
  bookmark: 'this-page' | 'after-password' | 'sign-in-page'
}) {
  const bookmarkText =
    bookmark === 'this-page'
      ? 'Bookmark this page so you can come back to the course.'
      : bookmark === 'after-password'
        ? 'After you choose a password, bookmark the sign-in page. That is the page to open next time.'
        : 'Bookmark the sign-in page so you can come back to the course.'
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <PronunciationIntro title={pronunciationCourse.title} showDetails={false} />
      <p className="mx-auto mt-4 max-w-md rounded-md bg-[#e8eaf6] px-3 py-2 text-center text-sm font-semibold leading-relaxed text-[#38438f]">
        {bookmarkText}
      </p>
      <div className="mx-auto mt-6 max-w-md rounded-lg bg-white p-6 shadow-md">{children}</div>
    </main>
  )
}
