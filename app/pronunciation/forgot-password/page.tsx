import PronunciationEntrance from '@/components/PronunciationEntrance'
import PronunciationForgotForm from '@/components/PronunciationForgotForm'

export default function PronunciationForgotPasswordPage() {
  return (
    <PronunciationEntrance bookmark="sign-in-page">
      <PronunciationForgotForm />
    </PronunciationEntrance>
  )
}
