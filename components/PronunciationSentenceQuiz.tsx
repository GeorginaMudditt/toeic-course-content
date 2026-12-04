'use client'

import { useEffect, useRef, useState } from 'react'
import type { PronunciationQuizQuestionView } from '@/lib/pronunciation-types'

export default function PronunciationSentenceQuiz({
  lessonId,
  questions,
  onFinished,
}: {
  lessonId: string
  questions: PronunciationQuizQuestionView[]
  onFinished: () => void
}) {
  const [picks, setPicks] = useState<Record<string, string>>({})
  const [correctIds, setCorrectIds] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [notice, setNotice] = useState('')
  const [playingId, setPlayingId] = useState<string | null>(null)
  const finished = useRef(false)

  const correct = new Set(correctIds)
  const correctQuestions = questions.filter((question) => correct.has(question.id))
  const openQuestions = questions.filter((question) => !correct.has(question.id))

  function choose(questionId: string, choice: string) {
    setPicks((current) => {
      const next = { ...current }
      if (next[questionId] === choice) delete next[questionId]
      else next[questionId] = choice
      return next
    })
    setNotice('')
  }

  function check() {
    if (openQuestions.some((question) => !picks[question.id])) {
      setNotice('Choose a word for each sentence, then check.')
      return
    }
    const nextCorrect = questions.filter(
      (question) => correct.has(question.id) || picks[question.id] === question.answer
    )
    setCorrectIds(nextCorrect.map((question) => question.id))
    setPicks({})
    setChecked(true)
    setNotice('')
    setPlayingId(null)
    if (nextCorrect.length === questions.length && !finished.current) {
      finished.current = true
      onFinished()
    }
  }

  function row(question: PronunciationQuizQuestionView, settled: boolean) {
    return (
      <li key={question.id} className="grid grid-cols-3 items-center gap-x-4 px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="w-5 shrink-0 text-sm tabular-nums text-gray-400">{questions.indexOf(question) + 1}</span>
          <SentenceAudio
            playing={playingId === question.id}
            onPlay={() => setPlayingId(question.id)}
            onStop={() => setPlayingId((current) => (current === question.id ? null : current))}
            src={
              question.hasAudio
                ? `/api/pronunciation/media?clipId=${encodeURIComponent(question.clipId)}&lesson=${encodeURIComponent(lessonId)}`
                : ''
            }
          />
        </div>
        {question.choices.map((choice) => {
          const chosen = settled ? choice === question.answer : picks[question.id] === choice
          const tone =
            settled && chosen
              ? 'border-green-700 bg-green-50 text-gray-900'
              : settled
                ? 'border-gray-200 bg-white text-gray-400'
                : chosen
                  ? 'border-[#38438f] bg-[#e8eaf6] text-gray-900'
                  : 'border-gray-200 bg-white text-gray-900 hover:border-[#38438f]'
          return (
            <div key={choice} className="flex justify-center">
              <button
                type="button"
                disabled={settled}
                onClick={() => choose(question.id, choice)}
                className={`rounded-lg border px-2.5 py-1 text-sm font-medium ${tone}`}
              >
                {choice}
              </button>
            </div>
          )
        })}
        {settled ? (
          <p className="col-span-3 pt-1 text-sm leading-relaxed text-gray-900">
            <HighlightedWord text={question.spoken} word={question.answer} />
          </p>
        ) : question.hasAudio ? null : (
          <p className="col-span-3 pt-1 text-sm text-gray-600">{question.spoken}</p>
        )}
      </li>
    )
  }

  const list = (items: PronunciationQuizQuestionView[], settled: boolean) => (
    <ul className="overflow-hidden rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100">
      {items.map((question) => row(question, settled))}
    </ul>
  )

  return (
    <section className="space-y-6">
      {checked && correctQuestions.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-gray-900">These answers are correct</h2>
          {list(correctQuestions, true)}
        </div>
      ) : null}

      {openQuestions.length > 0 ? (
        <div className="space-y-3">
          {checked ? <h2 className="text-base font-semibold text-gray-900">Try these ones again</h2> : null}
          {list(openQuestions, false)}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={check}
              className="rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white hover:bg-[#2d3678]"
            >
              Check answers
            </button>
            {notice ? <p className="text-sm text-gray-600">{notice}</p> : null}
          </div>
        </div>
      ) : null}
    </section>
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

function SentenceAudio({
  src,
  playing,
  onPlay,
  onStop,
}: {
  src: string
  playing: boolean
  onPlay: () => void
  onStop: () => void
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [missing, setMissing] = useState(!src)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || playing || audio.paused) return
    audio.pause()
  }, [playing])

  function play() {
    const audio = audioRef.current
    if (!audio) return
    try {
      if (audio.readyState > 0) audio.currentTime = 0
    } catch {
      // Seeking before the file has loaded is ignored.
    }
    onPlay()
    void audio.play().catch(() => {
      onStop()
      setMissing(true)
    })
  }

  if (!src) {
    return <span className="text-sm text-gray-600">This recording is still to add.</span>
  }

  return (
    <div className="flex shrink-0 items-center">
      <button
        type="button"
        onClick={play}
        aria-label="Play the sentence"
        className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${
          playing ? 'bg-[#2d3678] ring-2 ring-[#38438f] ring-offset-2' : 'bg-[#38438f] hover:bg-[#2d3678]'
        }`}
      >
        <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">
          <path d="M3 3.8v10.4c0 .8.9 1.3 1.6.9l8.2-5.2c.6-.4.6-1.3 0-1.7L4.6 2.9C3.9 2.5 3 3 3 3.8z" />
        </svg>
      </button>
      {missing ? <span className="ml-2 text-sm text-gray-600">This recording could not be played.</span> : null}
      <audio
        ref={audioRef}
        preload="none"
        src={src}
        className="pointer-events-none fixed bottom-0 left-0 -z-10 h-8 w-8 opacity-0"
        onEnded={onStop}
        onError={() => {
          onStop()
          setMissing(true)
        }}
      />
    </div>
  )
}
