'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { PronunciationClipView, PronunciationLessonView, PronunciationSpot } from '@/lib/pronunciation-types'
import { ipaChart, type IpaExample } from '@/lib/pronunciation-content'
import FoodSoundSort from '@/components/FoodSoundSort'
import PronunciationMouthDiagrams from '@/components/PronunciationMouthDiagrams'
import PronunciationFinish from '@/components/PronunciationFinish'
import PronunciationFollow from '@/components/PronunciationFollow'
import PronunciationSentenceQuiz from '@/components/PronunciationSentenceQuiz'

type LanguageChoice = 'off' | 'en' | 'fr'

export default function PronunciationLessonPlayer({
  lesson,
  nextLessonId,
  preview,
  learnerName,
  learnerEmail,
}: {
  lesson: PronunciationLessonView
  nextLessonId: string | null
  preview: boolean
  learnerName: string
  learnerEmail: string
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const lastVideoTime = useRef(0)
  const pendingVideoDelta = useRef(0)
  const [transcriptChoice, setTranscriptChoice] = useState<LanguageChoice>('off')
  const [completedClips, setCompletedClips] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(lesson.clips.map((clip) => [clip.id, clip.completed]))
  )
  const [lessonComplete, setLessonComplete] = useState(lesson.completed)
  const [quizSolved, setQuizSolved] = useState(lesson.hasQuiz && lesson.completed)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [playingClipId, setPlayingClipId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const videoSrc = lesson.hasVideo
    ? `/api/pronunciation/media?lessonId=${encodeURIComponent(lesson.id)}`
    : ''
  const showStage = Boolean(lesson.hasVideo || lesson.teachingNotes.trim() || lesson.explanationFr.trim())

  async function saveProgress(body: Record<string, unknown>) {
    if (preview) return null
    const response = await fetch('/api/pronunciation/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return response.json() as Promise<{ itemCompleted?: boolean }>
  }

  function onVideoTime(currentTime: number, duration: number, flush: boolean) {
    const delta = currentTime - lastVideoTime.current
    if (delta > 0 && delta < 1.5) pendingVideoDelta.current += delta
    lastVideoTime.current = currentTime
    if (!flush && pendingVideoDelta.current < 10) return
    const deltaSeconds = pendingVideoDelta.current
    pendingVideoDelta.current = 0
    void saveProgress({
      kind: 'lesson',
      lessonId: lesson.id,
      deltaSeconds,
      positionSeconds: currentTime,
      durationSeconds: duration,
    }).then((result) => {
      if (result?.itemCompleted) setLessonComplete(true)
    })
  }

  const transcript =
    transcriptChoice === 'fr' ? lesson.explanationFr : lesson.explanationEn.trim() || spokenLines(lesson.teachingNotes)

  const clipGroups = groupClips(lesson.clips.filter((clip) => clip.listed))
  const groupsSideBySide =
    clipGroups.length === 2 &&
    clipGroups.every(
      (group) =>
        !group.name.startsWith('pair:') &&
        !group.name.startsWith('columns:') &&
        !group.name.startsWith('pairs:') &&
        group.clips.length <= 20
    )
  const placedGroups = new Set(clipGroups.map((group) => group.name))
  const sentenceSpots = lesson.spots.filter((item) => !placedGroups.has(item.group))
  const [kitchenSolved, setKitchenSolved] = useState(false)
  const clipsToHear = lesson.clips.filter((clip) => clip.hasAudio)
  const clipsHeard = clipsToHear.every((clip) => completedClips[clip.id])
  const videoWatched = !lesson.hasVideo || lessonComplete
  const kitchenRequired = lesson.id === 'together-final'
  const canContinue = kitchenRequired ? kitchenSolved : preview || (clipsHeard && videoWatched)

  useEffect(() => {
    const video = videoRef.current
    if (video) video.playbackRate = playbackRate
  }, [playbackRate, videoSrc])

  function skipVideo(seconds: number) {
    const video = videoRef.current
    if (!video) return
    const duration = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY
    video.currentTime = Math.min(Math.max(0, video.currentTime + seconds), duration)
  }

  function renderSpot(item: (typeof lesson.spots)[number], divider: boolean) {
    const clip = lesson.clips.find((candidate) => candidate.id === item.clipId)
    const playable = clip && clip.hasAudio ? clip : null
    return (
      <VowelSpot
        key={item.clipId || item.prompt}
        spot={item}
        clip={playable}
        divider={divider}
        playbackRate={playbackRate}
        active={Boolean(playable && playingClipId === playable.id)}
        heard={Boolean(playable && completedClips[playable.id])}
        onPlay={() => playable && setPlayingClipId(playable.id)}
        onHeard={() => {
          if (!playable) return
          setCompletedClips((current) => ({ ...current, [playable.id]: true }))
        }}
        onProgress={async (deltaSeconds, positionSeconds, durationSeconds) => {
          if (!playable) return
          const result = await saveProgress({
            kind: 'clip',
            clipId: playable.id,
            deltaSeconds,
            positionSeconds,
            durationSeconds,
          })
          if (result?.itemCompleted) {
            setCompletedClips((current) => ({ ...current, [playable.id]: true }))
          }
        }}
      />
    )
  }

  function renderNestedClip(clip: PronunciationClipView) {
    return (
      <PracticeClipRow
        key={clip.id}
        nested
        clip={clip}
        active={playingClipId === clip.id}
        heard={Boolean(completedClips[clip.id])}
        rate={playbackRate}
        onPlay={() => setPlayingClipId(clip.id)}
        onHeard={() => setCompletedClips((current) => ({ ...current, [clip.id]: true }))}
        onProgress={async (deltaSeconds, positionSeconds, durationSeconds) => {
          const result = await saveProgress({
            kind: 'clip',
            clipId: clip.id,
            deltaSeconds,
            positionSeconds,
            durationSeconds,
          })
          if (result?.itemCompleted) {
            setCompletedClips((current) => ({ ...current, [clip.id]: true }))
          }
        }}
      />
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/pronunciation"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#c5c9e4] bg-[#e8eaf6] px-3.5 py-1.5 text-sm font-medium text-[#38438f] transition-colors hover:bg-[#d9dcf0]"
        >
          <ArrowIcon direction="back" />
          All lessons
        </Link>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">{lesson.title}</h1>
      </div>

      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      {showStage ? (
      <>
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="relative aspect-video bg-[#1a1d36]">
          {lesson.hasVideo ? (
            <video
              ref={videoRef}
              key={videoSrc}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full bg-black"
              src={videoSrc}
              onError={() => setError('This video could not be played.')}
              onPlaying={() => setError('')}
              onLoadedMetadata={(event) => {
                const video = event.currentTarget
                video.playbackRate = playbackRate
                if (lesson.positionSeconds > 1 && lesson.positionSeconds < video.duration - 1) {
                  video.currentTime = lesson.positionSeconds
                }
                lastVideoTime.current = video.currentTime
              }}
              onTimeUpdate={(event) => {
                const video = event.currentTarget
                if (!video.paused && video.duration) onVideoTime(video.currentTime, video.duration, false)
              }}
              onPause={(event) => {
                const video = event.currentTarget
                if (video.duration) onVideoTime(video.currentTime, video.duration, true)
              }}
              onEnded={(event) => {
                const video = event.currentTarget
                onVideoTime(video.duration, video.duration, true)
              }}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white">
                <PlayIcon />
              </span>
              <p className="mt-4 text-sm font-medium uppercase tracking-[0.18em] text-white/70">Video</p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-gray-200 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <ChoiceGroup
            label="Transcript"
            value={transcriptChoice}
            onChange={setTranscriptChoice}
            options={[
              { value: 'off', label: 'Hidden' },
              { value: 'en', label: 'English' },
              { value: 'fr', label: 'French' },
            ]}
          />
          {lesson.hasVideo ? (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => skipVideo(-10)}
                  aria-label="Back 10 seconds"
                  className="inline-flex items-center gap-1 rounded-full border border-[#c5c9e4] bg-[#e8eaf6] px-3 py-1.5 text-sm font-medium text-[#38438f] transition-colors hover:bg-[#d9dcf0]"
                >
                  <ArrowIcon direction="back" />
                  10s
                </button>
                <button
                  type="button"
                  onClick={() => skipVideo(10)}
                  aria-label="Forward 10 seconds"
                  className="inline-flex items-center gap-1 rounded-full border border-[#c5c9e4] bg-[#e8eaf6] px-3 py-1.5 text-sm font-medium text-[#38438f] transition-colors hover:bg-[#d9dcf0]"
                >
                  10s
                  <ArrowIcon direction="forward" />
                </button>
              </div>
              <SpeedControl value={playbackRate} onChange={setPlaybackRate} />
              <ListenMark heard={lessonComplete} heardLabel="Watched" waitingLabel="Not watched yet" />
            </div>
          ) : null}
        </div>
      </section>

      {transcriptChoice !== 'off' ? (
        <section className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[#38438f]">
            {transcriptChoice === 'fr' ? 'French translation' : 'English transcript'}
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-gray-800">
            {transcript.trim() ||
              (transcriptChoice === 'fr'
                ? 'The French translation will be added with the video.'
                : 'The English transcript will be added with the video.')}
          </p>
        </section>
      ) : null}
      </>
      ) : null}

      {lesson.id === 'welcome-how-to' ? (
        <section className="grid overflow-hidden rounded-2xl border border-gray-200 sm:grid-cols-2">
          <div className="flex items-center justify-center bg-[#e8eaf6] px-6 py-8">
            <PronunciationMouthDiagrams diagram={lesson.diagram} caption={false} />
          </div>
          <div className="flex flex-col items-start justify-center gap-5 bg-white px-6 py-8">
            {lesson.clips.map((clip) => (
              <div key={clip.id} className="flex items-center gap-3">
                <p className="font-medium text-gray-900">
                  {clip.label}
                  {clip.phonetics ? <span className="ml-2 font-normal text-gray-500">{clip.phonetics}</span> : null}
                </p>
                {clip.hasAudio ? <ListenMark heard={Boolean(completedClips[clip.id])} /> : null}
                {clip.hasAudio ? (
                  <ClipAudio
                    label={clip.label}
                    active={playingClipId === clip.id}
                    rate={playbackRate}
                    src={`/api/pronunciation/media?clipId=${encodeURIComponent(clip.id)}&v=5`}
                    onPlay={() => setPlayingClipId(clip.id)}
                    onHeard={() => setCompletedClips((current) => ({ ...current, [clip.id]: true }))}
                    onProgress={async (deltaSeconds, positionSeconds, durationSeconds) => {
                      const result = await saveProgress({
                        kind: 'clip',
                        clipId: clip.id,
                        deltaSeconds,
                        positionSeconds,
                        durationSeconds,
                      })
                      if (result?.itemCompleted) {
                        setCompletedClips((current) => ({ ...current, [clip.id]: true }))
                      }
                    }}
                  />
                ) : null}
              </div>
            ))}
            <SpeedControl value={playbackRate} onChange={setPlaybackRate} />
          </div>
        </section>
      ) : (
        <PronunciationMouthDiagrams diagram={lesson.diagram} />
      )}

      {lesson.resources.length > 0 ? (
        <div className="space-y-3">
          {lesson.resources.map((resource) => (
            <a
              key={resource.href}
              href={resource.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm hover:bg-[#f7f8fc]"
            >
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                  {resource.href.toLowerCase().includes('.pdf') ? 'Reference' : 'Link'}
                </span>
                <span className="mt-1 block font-medium text-[#38438f]">{resource.label}</span>
              </span>
              <span className="shrink-0 text-sm font-medium text-[#38438f]">
                {resource.href.toLowerCase().includes('.pdf') ? 'Open PDF' : 'Open'}
              </span>
            </a>
          ))}
        </div>
      ) : null}

      {lesson.id === 'welcome-ipa' ? (
        <IpaChart
          clips={lesson.clips}
          playbackRate={playbackRate}
          onPlaybackRate={setPlaybackRate}
          playingClipId={playingClipId}
          completedClips={completedClips}
          onPlay={setPlayingClipId}
          onHeard={(clipId) => setCompletedClips((current) => ({ ...current, [clipId]: true }))}
          onProgress={async (clipId, deltaSeconds, positionSeconds, durationSeconds) => {
            const result = await saveProgress({
              kind: 'clip',
              clipId,
              deltaSeconds,
              positionSeconds,
              durationSeconds,
            })
            if (result?.itemCompleted) {
              setCompletedClips((current) => ({ ...current, [clipId]: true }))
            }
          }}
        />
      ) : null}

      {preview && !lesson.hasVideo && lesson.teachingNotes.trim() ? (
        <section className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[#38438f]">Video script</h2>
          <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-gray-800">{lesson.teachingNotes}</p>
        </section>
      ) : null}

      {lesson.id === 'together-final' ? <FoodSoundSort onSolved={setKitchenSolved} /> : null}

      {lesson.id === 'minimal-pairs-quiz' ? <PronunciationFollow /> : null}

      {lesson.quiz.length > 0 ? (
        <section className="space-y-4">
          {lesson.id === 'minimal-pairs-quiz' ? (
            <h2 className="text-lg font-semibold text-gray-900">Minimal pairs quiz</h2>
          ) : null}
        <PronunciationSentenceQuiz
          lessonId={lesson.id}
          questions={lesson.quiz}
          onFinished={() => {
            setQuizSolved(true)
            void saveProgress({
              kind: 'lesson',
              lessonId: lesson.id,
              markComplete: true,
              deltaSeconds: 0,
              positionSeconds: 1,
              durationSeconds: 1,
            }).then((result) => {
              if (result?.itemCompleted) setLessonComplete(true)
            })
          }}
        />
        </section>
      ) : null}

      {lesson.id !== 'welcome-how-to' && lesson.id !== 'welcome-ipa' && (clipGroups.length > 0 || sentenceSpots.length > 0) ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Listen and repeat</h2>
              <p className="mt-1 text-sm text-gray-600">
                {lesson.clips.some((clip) => clip.stress)
                  ? 'Read each sentence aloud and tap the strong words. Then reveal the stress, listen, and repeat.'
                  : 'Read each one aloud first, then listen, compare, and repeat. Replay it as many times as you need.'}
              </p>
            </div>
            <SpeedControl value={playbackRate} onChange={setPlaybackRate} />
          </div>
          <div className={groupsSideBySide ? 'overflow-hidden rounded-2xl border border-gray-200 bg-white' : 'space-y-6'}>
            <div className={groupsSideBySide ? 'grid grid-cols-2 divide-x divide-gray-100' : 'space-y-6'}>
              {practiceSections(clipGroups).map((section, groupIndex) => {
                if (section.kind === 'sets') {
                  return (
                    <div key={section.title} className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                      <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-[#38438f]">{section.title}</h3>
                      <ul>
                        {section.rows.map((row) => {
                          const audioClip = row.find((clip) => clip.hasAudio) ?? null
                          return (
                            <li key={row[0].id} className={`grid divide-x border-b border-gray-100 last:border-b-0 ${setColumnClass(row.length)}`}>
                              <div className="flex items-center justify-center gap-1.5 py-2.5">
                                {audioClip ? <ListenMark heard={Boolean(completedClips[audioClip.id])} /> : null}
                                {audioClip ? (
                                  <ClipAudio
                                    label={row.map((clip) => clip.label).join(', ')}
                                    active={playingClipId === audioClip.id}
                                    rate={playbackRate}
                                    src={`/api/pronunciation/media?clipId=${encodeURIComponent(audioClip.id)}&v=5`}
                                    onPlay={() => setPlayingClipId(audioClip.id)}
                                    onHeard={() => setCompletedClips((current) => ({ ...current, [audioClip.id]: true }))}
                                    onProgress={async (deltaSeconds, positionSeconds, durationSeconds) => {
                                      const result = await saveProgress({
                                        kind: 'clip',
                                        clipId: audioClip.id,
                                        deltaSeconds,
                                        positionSeconds,
                                        durationSeconds,
                                      })
                                      if (result?.itemCompleted) {
                                        setCompletedClips((current) => ({ ...current, [audioClip.id]: true }))
                                      }
                                    }}
                                  />
                                ) : null}
                              </div>
                              {row.map((clip) => (
                                <div key={clip.id} className="flex min-w-0 items-center px-4 py-2.5">
                                  <p className="font-medium text-gray-900">
                                    {clip.label}
                                    {clip.phonetics ? <span className="ml-2 font-normal text-gray-500">{clip.phonetics}</span> : null}
                                  </p>
                                </div>
                              ))}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                }
                const group = section
                const pairedTitle = group.name.startsWith('pairs:') ? group.name.slice('pairs:'.length) : ''
                const pairedRows = pairedTitle
                  ? Array.from({ length: Math.ceil(group.clips.length / 2) }, (_, index) => [
                      group.clips[index * 2],
                      group.clips[index * 2 + 1],
                    ])
                  : null
                const pairTitle = group.name.startsWith('pair:')
                  ? group.name.slice('pair:'.length)
                  : group.name.startsWith('columns:')
                    ? group.name.slice('columns:'.length)
                    : ''
                const showPairsHeading = group.name.startsWith('pair:') && !practiceSections(clipGroups)[groupIndex - 1]?.name.startsWith('pair:')
                const pairSounds = pairTitle.split(' – ')
                const pairColumns =
                  pairSounds.length === 2
                    ? [
                        { title: pairSounds[0], clips: group.clips.filter((_, index) => index % 2 === 0) },
                        { title: pairSounds[1], clips: group.clips.filter((_, index) => index % 2 === 1) },
                      ]
                    : null
                return (
                <div key={group.name || 'practice'} className={showPairsHeading ? 'space-y-4' : ''}>
                  {showPairsHeading ? (
                    <h2 className="text-lg font-semibold text-gray-900">Minimal pairs</h2>
                  ) : null}
                <div
                  className={groupsSideBySide ? '' : 'overflow-hidden rounded-2xl border border-gray-200 bg-white'}
                >
                  {pairedRows ? (
                    <>
                      <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-[#38438f]">{pairedTitle}</h3>
                      <ul>
                        {pairedRows.map(([left, right]) => (
                          <li key={left.id} className="grid grid-cols-2 divide-x border-b border-gray-100 last:border-b-0">
                            {renderNestedClip(left)}
                            {right ? renderNestedClip(right) : <div />}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : pairColumns ? (
                    <div className="grid grid-cols-2 divide-x divide-gray-200">
                      {pairColumns.map((column) => (
                        <div key={column.title} className="min-w-0">
                          <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-[#38438f]">{column.title}</h3>
                          <ul>
                            {column.clips.map((clip) => (
                              <PracticeClipRow
                                key={clip.id}
                                clip={clip}
                                active={playingClipId === clip.id}
                                heard={Boolean(completedClips[clip.id])}
                                rate={playbackRate}
                                onPlay={() => setPlayingClipId(clip.id)}
                                onHeard={() => setCompletedClips((current) => ({ ...current, [clip.id]: true }))}
                                onProgress={async (deltaSeconds, positionSeconds, durationSeconds) => {
                                  const result = await saveProgress({
                                    kind: 'clip',
                                    clipId: clip.id,
                                    deltaSeconds,
                                    positionSeconds,
                                    durationSeconds,
                                  })
                                  if (result?.itemCompleted) {
                                    setCompletedClips((current) => ({ ...current, [clip.id]: true }))
                                  }
                                }}
                              />
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                  {group.name ? (
                    <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-[#38438f]">{group.name}</h3>
                  ) : null}
                  <ul>
                    {group.clips.map((clip) => (
                      <PracticeClipRow
                        key={clip.id}
                        clip={clip}
                        active={playingClipId === clip.id}
                        heard={Boolean(completedClips[clip.id])}
                        rate={playbackRate}
                        onPlay={() => setPlayingClipId(clip.id)}
                        onHeard={() => setCompletedClips((current) => ({ ...current, [clip.id]: true }))}
                        onProgress={async (deltaSeconds, positionSeconds, durationSeconds) => {
                          const result = await saveProgress({
                            kind: 'clip',
                            clipId: clip.id,
                            deltaSeconds,
                            positionSeconds,
                            durationSeconds,
                          })
                          if (result?.itemCompleted) {
                            setCompletedClips((current) => ({ ...current, [clip.id]: true }))
                          }
                        }}
                      />
                    ))}
                  </ul>
                    </>
                  )}
                  {lesson.spots
                    .filter((item) => item.group === group.name)
                    .map((item) => renderSpot(item, true))}
                </div>
                </div>
                )
              })}
            </div>
          </div>
          {sentenceSpots.length > 0 ? (
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              {sentenceSpots.map((item, index) => renderSpot(item, index > 0))}
            </div>
          ) : null}
        </section>
      ) : null}

      {lesson.id === 'minimal-pairs-quiz' && (preview || quizSolved) ? (
        <PronunciationFinish preview={preview} learnerName={learnerName} learnerEmail={learnerEmail} />
      ) : null}

      {nextLessonId ? (
        <NextLessonButton
          href={`/pronunciation/lessons/${nextLessonId}`}
          enabled={canContinue}
          message={
            kitchenRequired && !kitchenSolved
              ? 'Place every food on the right sound before you move to the next lesson.'
              : continueMessage(clipsHeard, videoWatched)
          }
        />
      ) : null}
    </div>
  )
}

function PracticeClipRow({
  clip,
  active,
  heard,
  rate,
  onPlay,
  onHeard,
  onProgress,
  nested = false,
}: {
  clip: PronunciationClipView
  active: boolean
  heard: boolean
  rate: number
  onPlay: () => void
  onHeard: () => void
  onProgress: (deltaSeconds: number, positionSeconds: number, durationSeconds: number) => void
  nested?: boolean
}) {
  const [revealed, setRevealed] = useState(false)
  const showStress = Boolean(clip.stress)
  const Row = nested ? 'div' : 'li'
  return (
    <Row className={`grid grid-cols-[minmax(0,1fr)_1.75rem_3.5rem] items-center ${nested ? 'h-full' : 'border-b border-gray-100 last:border-b-0'}`}>
      <div className="min-w-0 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="font-medium text-gray-900">
            <HighlightedWord text={clip.label} word={clip.focus} />
            {!showStress && clip.phonetics ? <span className="ml-2 font-normal text-gray-500">{clip.phonetics}</span> : null}
          </p>
          {showStress ? (
            <button
              type="button"
              aria-expanded={revealed}
              onClick={() => setRevealed((current) => !current)}
              className="rounded-full border border-[#38438f] px-3 py-1 text-sm font-medium text-[#38438f] hover:bg-[#e8eaf6]"
            >
              {revealed ? 'Hide stress' : 'Reveal stress'}
            </button>
          ) : null}
        </div>
        {showStress && revealed ? (
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <StressMarks pattern={clip.stress} />
            {clip.phonetics ? <span className="font-normal text-gray-500">{clip.phonetics}</span> : null}
          </p>
        ) : null}
      </div>
      <div className="flex items-center justify-center">
        {clip.hasAudio ? <ListenMark heard={heard} /> : null}
      </div>
      <div className="flex items-center justify-center py-2.5">
        {clip.hasAudio ? (
          <ClipAudio
            label={clip.label}
            active={active}
            rate={rate}
            src={`/api/pronunciation/media?clipId=${encodeURIComponent(clip.id)}&v=5`}
            onPlay={onPlay}
            onHeard={onHeard}
            onProgress={onProgress}
          />
        ) : null}
      </div>
    </Row>
  )
}

function HighlightedWord({ text, word }: { text: string; word: string }) {
  if (!word) return <>{text}</>
  const pattern = new RegExp(`(\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b)`, 'i')
  return (
    <>
      {text.split(pattern).map((part, index) =>
        part.toLowerCase() === word.toLowerCase() ? (
          <mark key={index} className="rounded bg-amber-200 px-0.5 text-gray-900">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  )
}

function StressMarks({ pattern }: { pattern: string }) {
  return (
    <span className="font-mono text-base tracking-wide text-gray-400" aria-label={pattern}>
      {Array.from(pattern).map((char, index) =>
        char === 'O' ? (
          <span key={index} className="font-bold text-[#38438f]">
            {char}
          </span>
        ) : (
          <span key={index}>{char}</span>
        )
      )}
    </span>
  )
}

function VowelSpot({
  spot,
  clip,
  playbackRate,
  active,
  heard,
  onPlay,
  onHeard,
  onProgress,
  divider = true,
}: {
  spot: PronunciationSpot
  clip: PronunciationClipView | null
  playbackRate: number
  active: boolean
  heard: boolean
  onPlay: () => void
  onHeard: () => void
  onProgress: (deltaSeconds: number, positionSeconds: number, durationSeconds: number) => void
  divider?: boolean
}) {
  const [revealed, setRevealed] = useState(false)
  return (
    <div className={`${divider ? 'border-t border-gray-100' : ''} py-3`}>
      {spot.prompt ? <p className="px-4 text-sm font-medium text-gray-900">{spot.prompt}</p> : null}
      <div className={`${spot.prompt ? 'mt-2 ' : ''}grid grid-cols-[minmax(0,1fr)_1.75rem_3.5rem] items-center`}>
        <p className="min-w-0 px-4 text-base leading-relaxed text-gray-800">
          {spot.parts.map((part, index) =>
            revealed && part.mark ? (
              <mark key={index} className="rounded bg-amber-200 px-0.5 text-gray-900">
                {part.text}
              </mark>
            ) : (
              <span key={index}>{part.text}</span>
            )
          )}
        </p>
        <div className="flex items-center justify-center">
          {clip ? <ListenMark heard={heard} /> : null}
        </div>
        <div className="flex items-center justify-center py-2.5">
          {clip ? (
            <ClipAudio
              label={clip.label}
              active={active}
              rate={playbackRate}
              src={`/api/pronunciation/media?clipId=${encodeURIComponent(clip.id)}&v=5`}
              onPlay={onPlay}
              onHeard={onHeard}
              onProgress={onProgress}
            />
          ) : null}
        </div>
        <div className="px-4 pt-3">
          <button
            type="button"
            aria-pressed={revealed}
            onClick={() => setRevealed((current) => !current)}
            className="rounded-full border border-[#c5c9e4] bg-[#e8eaf6] px-3.5 py-1.5 text-sm font-medium text-[#38438f] transition-colors hover:bg-[#d9dcf0]"
          >
            {revealed ? 'Hide' : 'Reveal'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ChoiceGroup({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: LanguageChoice
  onChange: (value: LanguageChoice) => void
  options: Array<{ value: LanguageChoice; label: string }>
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">{label}</span>
      <div className="flex rounded-full bg-[#e8eaf6] p-1">
        {options.map((option) => {
          const selected = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                selected ? 'bg-[#38438f] text-white shadow-sm' : 'text-[#38438f] hover:bg-white/70'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ArrowIcon({ direction }: { direction: 'back' | 'forward' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none">
      <path
        d={direction === 'back' ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5'}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" fill="currentColor">
      <path d="M8 6.2v9.6l8-4.8-8-4.8z" />
    </svg>
  )
}

function spokenLines(notes: string): string {
  return notes
    .split('\n')
    .filter((line) => !/^\s*\[[\s\S]*\]\s*$/.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function setColumnClass(wordCount: number): string {
  if (wordCount >= 3) return 'grid-cols-[6rem_repeat(3,minmax(0,1fr))]'
  return 'grid-cols-[6rem_repeat(2,minmax(0,1fr))]'
}

function practiceSections(groups: Array<{ name: string; clips: PronunciationClipView[] }>): Array<
  { kind: 'clips'; name: string; clips: PronunciationClipView[] } | { kind: 'sets'; name: string; title: string; rows: PronunciationClipView[][] }
> {
  const sections: Array<
    { kind: 'clips'; name: string; clips: PronunciationClipView[] } | { kind: 'sets'; name: string; title: string; rows: PronunciationClipView[][] }
  > = []
  for (const group of groups) {
    const match = /^sets:(.*)\|(\d+)$/.exec(group.name)
    if (!match) {
      sections.push({ kind: 'clips', name: group.name, clips: group.clips })
      continue
    }
    const title = match[1]
    const last = sections[sections.length - 1]
    if (last && last.kind === 'sets' && last.title === title) last.rows.push(group.clips)
    else sections.push({ kind: 'sets', name: group.name, title, rows: [group.clips] })
  }
  return sections
}

function groupClips(clips: PronunciationClipView[]): Array<{ name: string; clips: PronunciationClipView[] }> {
  const groups: Array<{ name: string; clips: PronunciationClipView[] }> = []
  for (const clip of clips) {
    const name = clip.group
    const last = groups[groups.length - 1]
    if (last && last.name === name) last.clips.push(clip)
    else groups.push({ name, clips: [clip] })
  }
  return groups
}

const PLAYBACK_SPEEDS = [0.75, 1]

function SpeedControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">Speed</span>
      <div className="flex rounded-full bg-[#e8eaf6] p-1">
        {PLAYBACK_SPEEDS.map((speed) => {
          const selected = value === speed
          return (
            <button
              key={speed}
              type="button"
              aria-pressed={selected}
              aria-label={speed === 1 ? 'Normal speed' : `${speed} times speed`}
              onClick={() => onChange(speed)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                selected ? 'bg-[#38438f] text-white shadow-sm' : 'text-[#38438f] hover:bg-white/70'
              }`}
            >
              {speed}×
            </button>
          )
        })}
      </div>
    </div>
  )
}

function continueMessage(clipsHeard: boolean, videoWatched: boolean): string {
  if (!clipsHeard && !videoWatched) {
    return 'Please watch the video and listen to all the audio clips before you move to the next lesson.'
  }
  if (!videoWatched) return 'Please watch the video before you move to the next lesson.'
  return 'Please listen to all the audio clips before you move to the next lesson.'
}

function NextLessonButton({ href, enabled, message }: { href: string; enabled: boolean; message: string }) {
  if (enabled) {
    return (
      <Link
        href={href}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#2d3678]"
      >
        Next lesson
        <ArrowIcon direction="forward" />
      </Link>
    )
  }

  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-disabled="true"
        className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full bg-gray-300 px-4 py-2 text-sm font-medium text-white"
      >
        Next lesson
        <ArrowIcon direction="forward" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 hidden w-72 rounded-lg bg-gray-900 px-3 py-2 text-sm leading-snug text-white shadow-lg group-hover:block group-focus-within:block"
      >
        {message}
      </span>
    </span>
  )
}

function ListenMark({
  heard,
  heardLabel = 'Listened',
  waitingLabel = 'Not listened yet',
}: {
  heard: boolean
  heardLabel?: string
  waitingLabel?: string
}) {
  return (
    <span
      className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
        heard ? 'bg-green-700 text-white' : 'border border-gray-300 bg-white text-transparent'
      }`}
      role="img"
      aria-label={heard ? heardLabel : waitingLabel}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none">
        <path d="M2.5 6.2 4.8 8.5 9.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

function ClipAudio({
  src,
  label,
  rate,
  active,
  onPlay,
  onHeard,
  onProgress,
}: {
  src: string
  label: string
  rate: number
  active: boolean
  onPlay: () => void
  onHeard: () => void
  onProgress: (deltaSeconds: number, positionSeconds: number, durationSeconds: number) => void
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const lastTime = useRef(0)
  const pending = useRef(0)

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate
  }, [rate])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || active || audio.paused) return
    audio.pause()
  }, [active])

  function capture(currentTime: number, duration: number, flush: boolean) {
    const delta = currentTime - lastTime.current
    if (delta > 0 && delta < 1.5) pending.current += delta
    lastTime.current = currentTime
    if (!flush && pending.current < 5) return
    const deltaSeconds = pending.current
    pending.current = 0
    if (duration) onProgress(deltaSeconds, currentTime, duration)
  }

  function play() {
    const audio = audioRef.current
    if (!audio) return
    audio.playbackRate = rate
    try {
      if (audio.readyState > 0) audio.currentTime = 0
    } catch {
      // Seeking before the file has loaded is ignored.
    }
    lastTime.current = 0
    onPlay()
    void audio.play()
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Play ${label}`}
        aria-pressed={active}
        onClick={play}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${
          active ? 'bg-[#2d3678] ring-2 ring-[#38438f] ring-offset-2' : 'bg-[#38438f] hover:bg-[#2d3678]'
        }`}
      >
        <SpeakerIcon />
      </button>
      <audio
        ref={audioRef}
        preload="none"
        src={src}
        className="pointer-events-none fixed bottom-0 left-0 -z-10 h-8 w-8 opacity-0"
        onTimeUpdate={(event) => {
          const audio = event.currentTarget
          if (!audio.paused && audio.duration) capture(audio.currentTime, audio.duration, false)
        }}
        onPause={(event) => {
          const audio = event.currentTarget
          if (audio.duration) capture(audio.currentTime, audio.duration, true)
        }}
        onEnded={(event) => {
          const audio = event.currentTarget
          if (audio.duration) capture(audio.duration, audio.duration, true)
          onHeard()
        }}
      />
    </>
  )
}

function SpeakerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4 9.5v5h3.2L12 19V5L7.2 9.5H4z" />
      <path d="M15.2 9.2a3.2 3.2 0 0 1 0 5.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17.4 7a6 6 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IpaChart({
  clips,
  playbackRate,
  onPlaybackRate,
  playingClipId,
  completedClips,
  onPlay,
  onHeard,
  onProgress,
}: {
  clips: PronunciationClipView[]
  playbackRate: number
  onPlaybackRate: (rate: number) => void
  playingClipId: string | null
  completedClips: Record<string, boolean>
  onPlay: (clipId: string) => void
  onHeard: (clipId: string) => void
  onProgress: (clipId: string, deltaSeconds: number, positionSeconds: number, durationSeconds: number) => void
}) {
  const byExample = new Map(clips.map((clip) => [clip.label, clip]))

  return (
    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">IPA chart</h2>
          <p className="mt-1 text-sm text-gray-600">British English. Play the example for each sound.</p>
        </div>
        <SpeedControl value={playbackRate} onChange={onPlaybackRate} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <IpaTable title="Vowels" rows={ipaChart.vowels} byExample={byExample} playbackRate={playbackRate} playingClipId={playingClipId} completedClips={completedClips} onPlay={onPlay} onHeard={onHeard} onProgress={onProgress} />
        <IpaTable title="Diphthongs" rows={ipaChart.diphthongs} byExample={byExample} playbackRate={playbackRate} playingClipId={playingClipId} completedClips={completedClips} onPlay={onPlay} onHeard={onHeard} onProgress={onProgress} />
      </div>
      <IpaTable
        title="Consonants"
        rows={ipaChart.consonants.flat()}
        byExample={byExample}
        playbackRate={playbackRate}
        playingClipId={playingClipId}
        completedClips={completedClips}
        onPlay={onPlay}
        onHeard={onHeard}
        onProgress={onProgress}
      />
    </section>
  )
}

function IpaTable({
  title,
  rows,
  byExample,
  playbackRate,
  playingClipId,
  completedClips,
  onPlay,
  onHeard,
  onProgress,
}: {
  title: string
  rows: IpaExample[]
  byExample: Map<string, PronunciationClipView>
  playbackRate: number
  playingClipId: string | null
  completedClips: Record<string, boolean>
  onPlay: (clipId: string) => void
  onHeard: (clipId: string) => void
  onProgress: (clipId: string, deltaSeconds: number, positionSeconds: number, durationSeconds: number) => void
}) {
  return (
    <div>
      {title ? <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#38438f]">{title}</h3> : null}
      <table className={`${title ? 'mt-3' : ''} w-full border-collapse`}>
        <tbody>
          {rows.map((row) => {
            const clip = byExample.get(row.example)
            return (
              <tr key={row.example} className="border-b border-gray-100 align-middle last:border-b-0">
                <td className="w-14 py-1.5 pr-2 font-semibold text-[#38438f]">{row.sound}</td>
                <td className="py-1.5 pr-2">
                  <span className="font-medium text-gray-900">{row.example}</span>
                  <span className="ml-2 text-sm text-gray-500">{row.phonetics}</span>
                </td>
                <td className="w-36 py-1.5 text-right">
                  {clip?.hasAudio ? (
                    <span className="inline-flex items-center justify-end gap-2">
                      <ListenMark heard={Boolean(completedClips[clip.id])} />
                      <ClipAudio
                        label={clip.label}
                        active={playingClipId === clip.id}
                        rate={playbackRate}
                        src={`/api/pronunciation/media?clipId=${encodeURIComponent(clip.id)}&v=5`}
                        onPlay={() => onPlay(clip.id)}
                        onHeard={() => onHeard(clip.id)}
                        onProgress={(deltaSeconds, positionSeconds, durationSeconds) =>
                          onProgress(clip.id, deltaSeconds, positionSeconds, durationSeconds)
                        }
                      />
                    </span>
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
