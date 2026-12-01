import { Suspense } from 'react'
import PronunciationEntrance from '@/components/PronunciationEntrance'
import PronunciationSetPasswordForm from '@/components/PronunciationSetPasswordForm'

export default function PronunciationStartPage() {
  return (
    <PronunciationEntrance bookmark="after-password">
      <Suspense fallback={<p className="text-center text-sm text-gray-600">Opening your course link…</p>}>
        <PronunciationSetPasswordForm />
      </Suspense>
    </PronunciationEntrance>
  )
}
