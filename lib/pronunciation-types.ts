export const PRONUNCIATION_COURSE_ID = 'pronunciation-course'

export const PRONUNCIATION_PACKAGES = [
  { id: 'individual', label: 'Individual licence', kind: 'INDIVIDUAL', seats: 1, priceEur: 29 },
  { id: 'company-5', label: '5 company licences', kind: 'COMPANY', seats: 5, priceEur: 125 },
  { id: 'company-10', label: '10 company licences', kind: 'COMPANY', seats: 10, priceEur: 225 },
  { id: 'company-25', label: '25 company licences', kind: 'COMPANY', seats: 25, priceEur: 475 },
] as const

export type PronunciationClipView = {
  id: string
  label: string
  phonetics: string
  /** The word inside the sentence that the phonetics describe. Empty for a single word. */
  focus: string
  /** Syllable stress, such as "o O o O". Empty when this clip has no reveal. */
  stress: string
  group: string
  sortOrder: number
  hasAudio: boolean
  completed: boolean
  listed: boolean
}

export type PronunciationSpotPart = {
  text: string
  mark?: boolean
}

export type PronunciationSpot = {
  group: string
  prompt: string
  parts: PronunciationSpotPart[]
  /** Hyphenated sentence recording, such as my-little-sister-lives-in-a-big-city.mp3. */
  audioFile: string
  clipId: string
}
export type PronunciationResourceView = {
  label: string
  href: string
}

export type PronunciationQuizQuestionView = {
  id: string
  focus: string
  reviewLessonId: string
  reviewTitle: string
  spoken: string
  answer: string
  choices: [string, string]
  clipId: string
  hasAudio: boolean
}

export type PronunciationLessonView = {
  id: string
  title: string
  explanationEn: string
  explanationFr: string
  teachingNotes: string
  resources: PronunciationResourceView[]
  diagram: 'th' | 'long-vowels' | 'english-r' | null
  sortOrder: number
  hasVideo: boolean
  hasQuiz: boolean
  completed: boolean
  positionSeconds: number
  clips: PronunciationClipView[]
  spots: PronunciationSpot[]
  quiz: PronunciationQuizQuestionView[]
}

export type PronunciationModuleView = {
  id: string
  title: string
  summary: string
  sortOrder: number
  lessons: PronunciationLessonView[]
}

export type PronunciationProgressSummary = {
  requiredLessons: number
  completedLessons: number
  requiredClips: number
  completedClips: number
  courseCompleted: boolean
}

export type PronunciationCourseView = {
  id: string
  title: string
  titleFr: string
  summary: string
  summaryFr: string
  modules: PronunciationModuleView[]
  progress: PronunciationProgressSummary | null
}

export type GiftedLearnerModuleStats = {
  moduleId: string
  title: string
  completedLessons: number
  requiredLessons: number
  completedClips: number
  requiredClips: number
  watchedSeconds: number
}

export type GiftedLearner = {
  enrolmentId: string
  name: string
  email: string
  invitedAt: string
  source: string
  completedLessons: number
  requiredLessons: number
  completedClips: number
  requiredClips: number
  watchedSeconds: number
  courseCompleted: boolean
  certificateRequestedAt: string | null
  lastActivityAt: string | null
  modules: GiftedLearnerModuleStats[]
}
