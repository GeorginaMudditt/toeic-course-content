'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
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
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [missed, setMissed] = useState<PronunciationQuizQuestionView[]>([])
  const [done, setDone] = useState(false)
  const finished = useRef(false)

  const question = questions[index]
  const total = questions.length

  function choose(choice: string) {
    if (!question || picked) return
    setPicked(choice)
    if (choice !== question.answer) setMissed((current) => [...current, question])
  }

  function next() {
    if (index + 1 >= total) {
      setDone(true)
      if (!finished.current) {
        finished.current = true
        onFinished()
      }
      return
    }
    setIndex((current) => current + 1)
    setPicked(null)
  }

  function restart() {
    setIndex(0)
    setPicked(null)
    setMissed([])
    setDone(false)
  }

  if (done) {
    const heard = total - missed.length
    return (
      <section className="space-y-4 rounded-2xl border border-gray-200 bg-white px-5 py-5">
        <h2 className="text-lg font-semibold text-gray-900">End of the quiz</h2>
        <p className="text-gray-800">
          You heard {heard} of {total} {total === 1 ? 'sentence' : 'sentences'} the first time.
        </p>
        {missed.length > 0 ? (
          <ul className="space-y-2">
            {missed.map((item) => (
              <li key={item.id} className="text-sm text-gray-700">
                <span className="font-medium text-gray-900">{item.spoken}</span>
                <span className="text-gray-500"> · {item.focus}</span>
                <Link href={`/pronunciation/lessons/${item.reviewLessonId}`} className="ml-2 font-medium text-[#38438f] hover:underline">
                  Review {item.reviewTitle}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-600">Every sentence was the word you chose.</p>
        )}
        <button
          type="button"
          onClick={restart}
          className="rounded-full border border-[#c5c9e4] bg-[#e8eaf6] px-3.5 py-1.5 text-sm font-medium text-[#38438f] hover:bg-[#d9dcf0]"
        >
          Try again
        </button>
      </section>
    )
  }

  if (!question) return null
  const correct = picked === question.answer
  const showSentence = Boolean(picked) || !question.hasAudio

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Listen, then choose</h2>
        <p className="mt-1 max-w-xl text-sm text-gray-600">
          Play the sentence. Two words are written down. Choose the one you heard. You can play it again before you decide.
        </p>
        <p className="mt-1 max-w-xl text-sm text-gray-500">
          Écoutez la phrase. Deux mots sont écrits. Choisissez celui que vous avez entendu. Vous pouvez réécouter avant de décider.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white px-5 py-5">
        <p className="text-sm font-medium text-[#38438f]">
          {index + 1} of {total}
        </p>
        <div className="mt-4">
          {question.hasAudio ? (
            <SentenceAudio
              key={question.id}
              label={question.spoken}
              src={`/api/pronunciation/media?clipId=${encodeURIComponent(question.clipId)}&lesson=${encodeURIComponent(lessonId)}`}
            />
          ) : (
            <p className="text-sm text-gray-600">This recording is still to add. The sentence is shown so you can check the wording.</p>
          )}
        </div>

        {showSentence ? (
          <p className="mt-4 text-base leading-relaxed text-gray-900">“{question.spoken}”</p>
        ) : null}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {question.choices.map((choice) => {
            const selected = picked === choice
            const isAnswer = picked && choice === question.answer
            const tone = !picked
              ? 'border-gray-200 bg-white hover:border-[#38438f] hover:bg-[#f7f8fc]'
              : isAnswer
                ? 'border-green-700 bg-green-50'
                : selected
                  ? 'border-red-400 bg-red-50'
                  : 'border-gray-200 bg-white'
            return (
              <button
                key={choice}
                type="button"
                disabled={Boolean(picked)}
                onClick={() => choose(choice)}
                className={`rounded-2xl border px-4 py-4 text-lg font-medium text-gray-900 ${tone}`}
              >
                {choice}
              </button>
            )
          })}
        </div>

        {picked ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-700">
              {correct ? "That's the one." : `You heard "${question.answer}".`}
              <span className="text-gray-500"> {question.focus}.</span>
              {correct ? null : (
                <Link
                  href={`/pronunciation/lessons/${question.reviewLessonId}`}
                  className="ml-2 font-medium text-[#38438f] hover:underline"
                >
                  Review {question.reviewTitle}
                </Link>
              )}
            </p>
            <button
              type="button"
              onClick={next}
              className="rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white hover:bg-[#2d3678]"
            >
              {index + 1 >= total ? 'Finish' : 'Next sentence'}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function SentenceAudio({ src, label }: { src: string; label: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [missing, setMissing] = useState(false)

  function play() {
    const audio = audioRef.current
    if (!audio) return
    try {
      if (audio.readyState > 0) audio.currentTime = 0
    } catch {
      // Seeking before the file has loaded is ignored.
    }
    setPlaying(true)
    void audio.play().catch(() => {
      setPlaying(false)
      setMissing(true)
    })
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={play}
        aria-label={`Play: ${label}`}
        className={`flex h-12 w-12 items-center justify-center rounded-full text-white ${
          playing ? 'bg-[#2d3678] ring-2 ring-[#38438f] ring-offset-2' : 'bg-[#38438f] hover:bg-[#2d3678]'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">
          <path d="M3 3.8v10.4c0 .8.9 1.3 1.6.9l8.2-5.2c.6-.4.6-1.3 0-1.7L4.6 2.9C3.9 2.5 3 3 3 3.8z" />
        </svg>
      </button>
      <span className="text-sm font-medium text-gray-700">{missing ? 'This recording could not be played.' : 'Play the sentence'}</span>
      <audio
        ref={audioRef}
        preload="none"
        src={src}
        className="pointer-events-none fixed bottom-0 left-0 -z-10 h-8 w-8 opacity-0"
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false)
          setMissing(true)
        }}
      />
    </div>
  )
}
