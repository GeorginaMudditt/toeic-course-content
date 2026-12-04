import { pronunciationCourse } from '@/lib/pronunciation-content'

export type PronunciationSearchHit = {
  lessonId: string
  lessonTitle: string
  moduleTitle: string
  snippet: string
}

const MAX_RESULTS = 8

export function searchPronunciationCourse(query: string): PronunciationSearchHit[] {
  const needle = normalize(query)
  if (needle.length < 2) return []

  const hits: Array<PronunciationSearchHit & { rank: number }> = []
  for (const module of pronunciationCourse.modules) {
    for (const lesson of module.lessons) {
      const fields = searchableFields(lesson)
      const match = fields.find((field) => field.text.includes(needle))
      if (!match) continue
      hits.push({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        moduleTitle: module.title,
        snippet: snippet(match.raw, needle),
        rank: match.rank,
      })
    }
  }

  return hits
    .sort((a, b) => a.rank - b.rank || a.lessonTitle.localeCompare(b.lessonTitle))
    .slice(0, MAX_RESULTS)
    .map(({ rank: _rank, ...hit }) => hit)
}

function searchableFields(lesson: (typeof pronunciationCourse.modules)[number]['lessons'][number]) {
  return [
    { rank: 0, raw: lesson.title, text: normalize(lesson.title) },
    ...lesson.clips.flatMap((clip) => [
      { rank: 1, raw: clip.label, text: normalize(clip.label) },
      { rank: 1, raw: clip.spoken || '', text: normalize(clip.spoken || '') },
    ]),
    ...lesson.quiz.flatMap((question) => [
      { rank: 1, raw: question.focus, text: normalize(question.focus) },
      { rank: 1, raw: question.spoken, text: normalize(question.spoken) },
      ...question.choices.map((choice) => ({ rank: 1, raw: choice, text: normalize(choice) })),
    ]),
    { rank: 2, raw: lesson.teachingNotes, text: normalize(lesson.teachingNotes) },
  ].filter((field) => field.text.length > 0)
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\//g, ' ')
    .replace(/[^a-z0-9θðʃʒŋæɑɒɔɜəɪʊʌ]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function snippet(raw: string, needle: string): string {
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^\[[\s\S]*\]$/.test(line))
  const line = lines.find((item) => normalize(item).includes(needle)) || lines[0] || raw
  const plain = line.replace(/\s+/g, ' ').trim()
  if (plain.length <= 120) return plain
  const at = plain.toLowerCase().indexOf(needle)
  let start = Math.max(0, (at >= 0 ? at : 0) - 36)
  if (start > 0) {
    const space = plain.lastIndexOf(' ', start + 16)
    if (space >= 0) start = space + 1
  }
  const excerpt = plain.slice(start, start + 120).trim()
  const end = start + excerpt.length < plain.length
  return `${start > 0 ? '…' : ''}${excerpt}${end ? '…' : ''}`
}
