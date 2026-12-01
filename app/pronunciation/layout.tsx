import PronunciationFooter from '@/components/PronunciationFooter'

export const metadata = {
  title: 'English Pronunciation for French Speakers',
}

export default function PronunciationLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <div className="flex-1">{children}</div>
      <PronunciationFooter />
    </div>
  )
}
