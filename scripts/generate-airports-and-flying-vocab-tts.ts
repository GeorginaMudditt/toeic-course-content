/**
 * Generate Airports and Flying worksheet pronunciation audio via ElevenLabs TTS.
 * Saves to public/vocab-audio/airports-and-flying-vocab-audio/{word}.mp3
 *
 * Usage:
 *   npx tsx scripts/generate-airports-and-flying-vocab-tts.ts
 *   npx tsx scripts/generate-airports-and-flying-vocab-tts.ts --dry-run
 *   npx tsx scripts/generate-airports-and-flying-vocab-tts.ts --skip-existing
 */
import { config } from 'dotenv'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { join, resolve } from 'path'

config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

const ALICE_VOICE_ID = 'Xb7hH8MSUJpSbSDYk0k2'
const TTS_MODEL_ID = 'eleven_turbo_v2_5'
const TTS_LANGUAGE_CODE = 'en'
const TTS_SEED = 42
const TTS_SPEED = 0.85

const OUTPUT_DIR = join(process.cwd(), 'public', 'vocab-audio', 'airports-and-flying-vocab-audio')
const CACHE_DIR = join(process.cwd(), '.cache', 'airports-and-flying-vocab-audio')
const AUDIO_BUCKET = 'vocab-audio'
const STORAGE_PREFIX = 'airports-and-flying-vocab-audio'

const WORDS: ReadonlyArray<{ file: string; tts_text?: string }> = [
  { file: 'check-in desk' },
  { file: 'boarding pass' },
  { file: 'hand luggage' },
  { file: 'checked luggage' },
  { file: 'baggage allowance' },
  { file: 'departure gate' },
  { file: 'duty-free shop' },
  { file: 'customs' },
  { file: 'cabin crew' },
  { file: 'flight attendant' },
  { file: 'aisle seat' },
  { file: 'window seat' },
  { file: 'seat belt' },
  { file: 'tray table' },
  { file: 'overhead locker' },
  { file: 'life jacket' },
  { file: 'emergency exit' },
  { file: 'to board' },
  { file: 'to take off' },
  { file: 'to land', tts_text: 'to land.' },
]

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function audioFilename(file: string): string {
  return `${file}.mp3`
}

async function generateSpeech(apiKey: string, text: string, seed: number): Promise<Buffer> {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${ALICE_VOICE_ID}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: TTS_MODEL_ID,
        language_code: TTS_LANGUAGE_CODE,
        seed,
        voice_settings: {
          stability: 0.85,
          similarity_boost: 0.85,
          style: 0,
          use_speaker_boost: true,
          speed: TTS_SPEED,
        },
      }),
    }
  )

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`ElevenLabs API error ${response.status}: ${body}`)
  }

  return Buffer.from(await response.arrayBuffer())
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const skipExisting = process.argv.includes('--skip-existing')
  const forceRegenerate = process.argv.includes('--force')

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!dryRun && !apiKey) {
    throw new Error('ELEVENLABS_API_KEY is missing. Add it to .env.local and try again.')
  }

  console.log(`Voice: Alice (${ALICE_VOICE_ID}), speed: ${TTS_SPEED}`)
  console.log(`Output: ${OUTPUT_DIR}`)
  console.log(`Words: ${WORDS.length}`)

  if (dryRun) {
    for (const item of WORDS) {
      console.log(`  [dry-run] ${item.tts_text ?? item.file} → ${audioFilename(item.file)}`)
    }
    return
  }

  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true })
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true })

  let generated = 0
  let skipped = 0
  let failed = 0

  for (const item of WORDS) {
    const filename = audioFilename(item.file)
    const outPath = join(OUTPUT_DIR, filename)
    const cachePath = join(CACHE_DIR, filename.replace(/[^a-z0-9.-]+/gi, '_'))

    if (skipExisting && existsSync(outPath) && !forceRegenerate) {
      console.log(`  skip (exists): ${item.file}`)
      skipped++
      continue
    }

    try {
      const spokenText = item.tts_text ?? item.file
      const seed = item.tts_text ? TTS_SEED + spokenText.length : TTS_SEED

      let audioBuffer: Buffer
      if (!forceRegenerate && existsSync(cachePath)) {
        audioBuffer = readFileSync(cachePath)
        console.log(`  cache hit: ${item.file}`)
      } else {
        console.log(`  generating: ${item.file}`)
        audioBuffer = await generateSpeech(apiKey!, spokenText, seed)
        writeFileSync(cachePath, audioBuffer)
        await sleep(300)
      }

      writeFileSync(outPath, audioBuffer)
      generated++
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error(`  FAILED: ${item.file} — ${message}`)
      failed++
    }
  }

  console.log(`\nDone. Generated: ${generated}, skipped: ${skipped}, failed: ${failed}`)
  if (failed > 0) process.exit(1)

  await uploadAudio()
}

async function uploadAudio() {
  const { supabaseServer } = await import('../lib/supabase')
  const { data: buckets } = await supabaseServer.storage.listBuckets()
  if (!buckets?.some((bucket) => bucket.name === AUDIO_BUCKET)) {
    const { error } = await supabaseServer.storage.createBucket(AUDIO_BUCKET, { public: true })
    if (error) throw new Error(`Failed to create bucket "${AUDIO_BUCKET}": ${error.message}`)
    console.log(`Created public bucket: ${AUDIO_BUCKET}`)
  }

  const files = readdirSync(OUTPUT_DIR).filter((name) => name.endsWith('.mp3'))
  for (const filename of files) {
    const storagePath = `${STORAGE_PREFIX}/${filename}`
    const { error } = await supabaseServer.storage.from(AUDIO_BUCKET).upload(storagePath, readFileSync(join(OUTPUT_DIR, filename)), {
      contentType: 'audio/mpeg',
      upsert: true,
    })
    if (error) throw new Error(`Upload failed for ${filename}: ${error.message}`)
    const { data } = supabaseServer.storage.from(AUDIO_BUCKET).getPublicUrl(storagePath)
    console.log(`  uploaded: ${data.publicUrl}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
