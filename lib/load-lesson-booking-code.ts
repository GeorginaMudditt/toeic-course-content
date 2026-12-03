import {
  getLessonBookingCode,
  LESSON_BOOKING_CODE_ITEM_SLUG,
  parseLessonBookingCode,
} from '@/lib/lesson-booking-codes'
import { supabaseServer } from '@/lib/supabase'

export async function loadLessonBookingCode(
  studentId: string,
  studentName: string | null | undefined
): Promise<string | null> {
  try {
    const { data, error } = await supabaseServer
      .from('StudentOnboardingChecklistItem')
      .select('note, status')
      .eq('studentId', studentId)
      .eq('itemSlug', LESSON_BOOKING_CODE_ITEM_SLUG)
      .maybeSingle()

    if (!error && data?.status === 'COMPLETED') {
      const fromChecklist = parseLessonBookingCode(data.note)
      if (fromChecklist) return fromChecklist
    }
  } catch (error) {
    console.error('Error loading lesson booking code:', error)
  }

  return getLessonBookingCode(studentName)
}
