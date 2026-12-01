import { Suspense } from 'react'
import PronunciationEntrance from '@/components/PronunciationEntrance'
import PronunciationLoginForm from '@/components/PronunciationLoginForm'

export default function PronunciationLoginPage() {
  return (
    <PronunciationEntrance bookmark="this-page">
      <Suspense fallback={<p className="text-center text-sm text-gray-600">Loading…</p>}>
        <PronunciationLoginForm />
      </Suspense>
    </PronunciationEntrance>
  )
}
