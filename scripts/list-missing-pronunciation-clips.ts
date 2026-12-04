import { readdirSync, writeFileSync } from 'fs'
import path from 'path'
import { pronunciationCourse } from '../lib/pronunciation-content'

const files = new Set(
  readdirSync(path.join(process.cwd(), 'pronunciation-media'))
    .filter((file) => file.toLowerCase().endsWith('.mp3'))
    .map((file) => file.toLowerCase())
)

function has(name: string | null | undefined): boolean {
  return Boolean(name) && files.has(name!.toLowerCase())
}

type Row = {
  module: string
  lesson: string
  say: string
  focus: string
  phonetics: string
  stress: string
  file: string
}

const missing: Row[] = []
for (const module of pronunciationCourse.modules) {
  for (const lesson of module.lessons) {
    for (const clip of lesson.clips) {
      if (clip.group?.startsWith('sets:')) {
        const first = lesson.clips.find((item) => item.group === clip.group)
        if (first !== clip) continue
      }
      const spoken = (clip.spoken || '').trim()
      const label = (clip.label || '').trim()
      const say = spoken || label
      const simple = say
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
      const slugFile = simple ? `${simple}.mp3` : ''
      if (has(clip.audioFile) || has(`${label}.mp3`) || has(`${spoken}.mp3`) || has(slugFile)) continue
      const autoName = Boolean(clip.audioFile?.startsWith(`${lesson.id}-`))
      const file = (!autoName && clip.audioFile) || slugFile || clip.audioFile || ''
      if (!file) continue
      missing.push({
        module: module.title,
        lesson: lesson.title,
        say: label,
        focus: clip.focus || '',
        phonetics: clip.phonetics || '',
        stress: clip.stress || '',
        file,
      })
    }
  }
}

const counts = new Map<string, number>()
for (const row of missing) counts.set(row.lesson, (counts.get(row.lesson) || 0) + 1)
console.log('missing', missing.length)
for (const [lesson, count] of counts) console.log(String(count).padStart(4), lesson)

const sections = new Map<string, Row[]>()
for (const row of missing) {
  const key = `${row.module} — ${row.lesson}`
  const list = sections.get(key) || []
  list.push(row)
  sections.set(key, list)
}

const body = [...sections.entries()]
  .map(([title, rows]) => {
    const items = rows
      .map(
        (row) => `<li><p class="say">${highlightWord(row.say, row.focus)}</p>${
          row.phonetics ? `<p class="phon">${escapeHtml(row.phonetics)}${row.stress ? ` · ${escapeHtml(row.stress)}` : ''}</p>` : ''
        }<p class="file">${escapeHtml(row.file)}</p></li>`
      )
      .join('')
    return `<section><h2>${escapeHtml(title)} <span>${rows.length}</span></h2><ol>${items}</ol></section>`
  })
  .join('')

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Pronunciation clips still to record</title>
<style>
  body { margin: 0; font-family: Georgia, serif; color: #1c2140; background: #f4f5fb; }
  header { background: #38438f; color: white; padding: 28px 24px 22px; }
  header p { margin: 8px 0 0; max-width: 40rem; color: #e4e7f7; }
  main { max-width: 46rem; margin: 0 auto; padding: 24px 16px 64px; }
  section { background: white; border-radius: 16px; padding: 8px 22px 18px; margin: 0 0 18px; }
  h2 { font-size: 1.15rem; display: flex; justify-content: space-between; gap: 12px; }
  h2 span { color: #38438f; }
  li { padding: 10px 0; border-top: 1px solid #e6e8f2; }
  .say { margin: 0; font-size: 1.15rem; }
  mark { background: #f6e4b0; color: inherit; padding: 0 2px; border-radius: 3px; }
  .phon, .file { margin: 3px 0 0; color: #5c647a; font-family: ui-monospace, monospace; font-size: 0.92rem; }
</style>
<body>
<header>
  <h1>Clips still to record</h1>
  <p>${missing.length} recordings are not in the pronunciation folder yet. Say the whole line, then save the MP3 under the filename shown. The highlighted word is the one the phonetics describe.</p>
</header>
<main>${body}</main>
</body>
</html>`

const out = path.join(process.cwd(), 'pronunciation-clips-to-record.html')
writeFileSync(out, html)
console.log(out)

function highlightWord(text: string, word: string): string {
  const safe = escapeHtml(text)
  if (!word) return safe
  const pattern = new RegExp(`(\\b${escapeHtml(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b)`, 'i')
  return safe.replace(pattern, '<mark>$1</mark>')
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
