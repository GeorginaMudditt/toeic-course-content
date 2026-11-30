/**
 * Cabin Crew listening: four speakers (3 female, 1 male; UK and US accents).
 * Uses the Mac speech voices, saves mp3 files under public/audio/cabin-crew/,
 * and uploads them to the public Supabase bucket travel-english.
 *
 * Usage:
 *   npx tsx scripts/generate-cabin-crew-listening-tts.ts
 *   npx tsx scripts/generate-cabin-crew-listening-tts.ts --force
 */

import { config } from 'dotenv'
import { execFileSync } from 'child_process'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { join, resolve } from 'path'

config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

const OUTPUT_DIR = join(process.cwd(), 'public', 'audio', 'cabin-crew')
const AUDIO_BUCKET = 'travel-english'
/** Slightly slower than the default speaking rate, so B1 students can follow. */
const SPEAK_RATE = '155'

type Speaker = {
  id: string
  file: string
  voice: string
  voiceName: string
  text: string
}

const SPEAKERS: Speaker[] = [
  {
    id: 'speaker-1',
    file: 'cabin-crew-speaker-1.mp3',
    voice: 'Samantha (English (US))',
    voiceName: 'Samantha, American woman',
    text: "I've had my current job for four years. I got the job after I'd been with my airline for five years, so I've been flying for nine years. I was happy to get a pay increase, but the best part of the job is going on international flights. I had to pass an English test for that. And now I have a regular flight schedule. I got very tired of being on call and having to go to work whenever the phone rang.",
  },
  {
    id: 'speaker-2',
    file: 'cabin-crew-speaker-2.mp3',
    voice: 'Flo (English (UK))',
    voiceName: 'Flo, British woman',
    text: "I started as a flight attendant nineteen years ago. I've worked for three different airlines. Now I've got the top job. I've been doing it for a year. I'm in charge of running the whole cabin. I tell the flight crew when the cabin is secure for take-off and landing, I make all the announcements, and I report any missing or broken emergency equipment to the pilots after the pre-flight check. I operate the doors, too. I also look after the manifest, take care of all the required paperwork and reports for each flight, and also account for all of the money.",
  },
  {
    id: 'speaker-3',
    file: 'cabin-crew-speaker-3.mp3',
    voice: 'Daniel (English (UK))',
    voiceName: 'Daniel, British man',
    text: "I'm a new recruit. I finished my training eighteen months ago, and I've been doing this job for about a year. It's hard work. But I love it. My main responsibility is passenger safety. Of course, I also look after passengers' comfort, but safety is the most important thing. A lot of passengers don't understand that. Some people think I'm a waiter.",
  },
  {
    id: 'speaker-4',
    file: 'cabin-crew-speaker-4.mp3',
    voice: 'Sandy (English (US))',
    voiceName: 'Sandy, American woman',
    text: "I've had this job for two years, but I've been with the airline for twelve years. I'm responsible for the entire cabin and all the flight attendants. I report to the cabin service director. We work closely together, so sometimes I make announcements, help with the doors, or take care of paperwork. I enjoy the responsibility.",
  },
]

function generateSpeech(speaker: Speaker, outputFile: string) {
  const aiffFile = outputFile.replace(/\.mp3$/, '.aiff')
  execFileSync('say', ['-v', speaker.voice, '-r', SPEAK_RATE, '-o', aiffFile, speaker.text], {
    stdio: 'inherit',
  })
  execFileSync(
    'ffmpeg',
    ['-y', '-i', aiffFile, '-codec:a', 'libmp3lame', '-qscale:a', '4', outputFile],
    { stdio: 'inherit' }
  )
  unlinkSync(aiffFile)
}

async function uploadToStorage(fileName: string, audio: Buffer) {
  const { supabaseServer } = await import('../lib/supabase')
  const { error } = await supabaseServer.storage.from(AUDIO_BUCKET).upload(fileName, audio, {
    contentType: 'audio/mpeg',
    upsert: true,
  })
  if (error) throw new Error(`Upload failed for ${fileName}: ${error.message}`)

  const { data } = supabaseServer.storage.from(AUDIO_BUCKET).getPublicUrl(fileName)
  console.log(`Uploaded ${data.publicUrl}`)
}

async function main() {
  const force = process.argv.includes('--force')
  mkdirSync(OUTPUT_DIR, { recursive: true })

  for (const speaker of SPEAKERS) {
    const outputFile = join(OUTPUT_DIR, speaker.file)
    if (!existsSync(outputFile) || force) {
      console.log(`Generating ${speaker.id}: ${speaker.voiceName}`)
      generateSpeech(speaker, outputFile)
    } else {
      console.log(`Already exists: ${outputFile}`)
    }

    const audio = readFileSync(outputFile)
    if (audio.length < 1000) {
      throw new Error(`${speaker.id} audio is unexpectedly small (${audio.length} bytes)`)
    }
    console.log(`${speaker.file}: ${audio.length} bytes`)
    await uploadToStorage(speaker.file, audio)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
