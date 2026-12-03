export const LESSON_BOOKING_CODE_ITEM_SLUG = 'issue-lesson-booking-code'

const BOOKING_CODE_PATTERN = /^[A-Z0-9]{8}$/

/**
 * Students whose code was added before the onboarding step stored it.
 * New codes are read from the "Issue code to book lessons" checklist note.
 * This list is only a fallback when that note has no code yet.
 */
const LESSON_BOOKING_CODES = [
  { name: 'Hugo Arnoult', code: '78HJBVLV' },
  { name: 'Anna Raikova', code: '6XWPHYST' },
  { name: 'Xavier Simon', code: 'HXP47KUL' },
  { name: 'Dovile KEDIKAITE', code: 'DM5RUG7Q' },
  { name: 'Evan Gimeno-Bonato', code: 'J6V6FL63' },
  { name: 'Fatima OUALI', code: 'G2GEUN45' },
  { name: 'Thomas TINEL', code: 'E89Z9QEY' },
  { name: 'Marjory LEGRAND', code: 'GECGZWWA' },
] as const

function normalizeName(name: string) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseLessonBookingCode(value: string | null | undefined): string | null {
  if (!value) return null
  const firstLine = value.split(/\r?\n/, 1)[0] ?? ''
  const compact = firstLine.replace(/\s+/g, '').toUpperCase()
  return BOOKING_CODE_PATTERN.test(compact) ? compact : null
}

export function splitLessonBookingNote(note: string | null | undefined): {
  code: string
  details: string
} {
  if (!note?.trim()) return { code: '', details: '' }
  const lines = note.split(/\r?\n/)
  const code = parseLessonBookingCode(lines[0])
  if (!code) return { code: '', details: note.trim() }
  return { code, details: lines.slice(1).join('\n').trim() }
}

export function formatLessonBookingNote(code: string, details: string): string | null {
  const normalized = parseLessonBookingCode(code)
  if (!normalized) return null
  const extra = details.trim()
  return extra ? `${normalized}\n${extra}` : normalized
}

export function canonicalizeLessonBookingNote(note: string | null | undefined): string | null {
  const { code, details } = splitLessonBookingNote(note)
  if (!code) return null
  return formatLessonBookingNote(code, details)
}

export function getLessonBookingCode(studentName: string | null | undefined): string | null {
  if (!studentName) return null
  const normalized = normalizeName(studentName)
  return LESSON_BOOKING_CODES.find((entry) => normalizeName(entry.name) === normalized)?.code ?? null
}
