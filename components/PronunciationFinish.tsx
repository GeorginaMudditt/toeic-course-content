'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

type Gap = {
  lessonId: string
  title: string
  video: boolean
  clips: number
}

type Mode = 'closed' | 'checking' | 'missing' | 'celebrate' | 'confirmed'

export default function PronunciationFinish({
  preview,
  learnerName,
  learnerEmail,
}: {
  preview: boolean
  learnerName: string
  learnerEmail: string
}) {
  const [mode, setMode] = useState<Mode>('closed')
  const [missing, setMissing] = useState<Gap[]>([])
  const [name, setName] = useState(learnerName)
  const [email, setEmail] = useState(learnerEmail)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [burst, setBurst] = useState(0)

  async function open() {
    setError('')
    if (preview) {
      setName(learnerName)
      setEmail(learnerEmail)
      setBurst((current) => current + 1)
      setMode('celebrate')
      return
    }
    setMode('checking')
    const response = await fetch('/api/pronunciation/finish')
    const body = (await response.json()) as { ready?: boolean; missing?: Gap[]; name?: string; email?: string; error?: string }
    if (!response.ok) {
      setError(body.error || 'Could not check the course')
      setMode('closed')
      return
    }
    setName(body.name || learnerName)
    setEmail(body.email || learnerEmail)
    if (body.ready) {
      setBurst((current) => current + 1)
      setMode('celebrate')
      return
    }
    setMissing(body.missing || [])
    setMode('missing')
  }

  async function confirm() {
    setError('')
    if (preview) {
      setMode('confirmed')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/pronunciation/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      })
      const body = (await response.json()) as { saved?: boolean; sent?: boolean; error?: string }
      if (!response.ok) {
        setError(body.error || 'Could not send the certificate')
        return
      }
      setMode('confirmed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void open()}
        className="inline-flex items-center rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#2d3678]"
      >
        Finish course
      </button>
      {error && mode === 'closed' ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {mode === 'checking' ? <p className="mt-3 text-sm text-gray-600">Checking the videos and practice clips.</p> : null}

      {mode === 'missing' ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1d36]/40 px-4" role="dialog" aria-modal="true" aria-labelledby="finish-missing-title">
          <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white px-5 py-5 shadow-xl">
            <h2 id="finish-missing-title" className="text-lg font-semibold text-gray-900">
              Go back and finish the recordings
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-700">
              Some videos and practice clips still need a tick. Watch or listen to the ones below, then come back and finish the course.
            </p>
            <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
              {missing.map((item) => (
                <li key={item.lessonId} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span>
                    <Link href={`/pronunciation/lessons/${item.lessonId}`} className="font-medium text-[#38438f] hover:underline">
                      {item.title}
                    </Link>
                    <span className="mt-0.5 block text-sm text-gray-600">{gapLabel(item)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setMode('closed')}
              className="mt-4 rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white hover:bg-[#2d3678]"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}

      {mode === 'celebrate' || mode === 'confirmed' ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1d36]/40 px-4" role="dialog" aria-modal="true" aria-labelledby="finish-celebrate-title">
          {burst > 0 ? <ConfettiBurst key={burst} /> : null}
          <div className="w-full max-w-lg rounded-2xl bg-white px-5 py-5 shadow-xl">
            <h2 id="finish-celebrate-title" className="text-lg font-semibold text-gray-900">
              Congratulations
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-700">
              You have finished the pronunciation course.
            </p>
            {mode === 'celebrate' ? (
              <form
                className="mt-4 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  void confirm()
                }}
              >
                <label className="block text-sm text-gray-800">
                  This is your name as it will appear on your certificate
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-base text-gray-900"
                    autoComplete="name"
                  />
                </label>
                <label className="block text-sm text-gray-800">
                  Your certificate will be emailed to
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-base text-gray-900"
                    autoComplete="email"
                  />
                </label>
                {error ? <p className="text-sm text-red-700">{error}</p> : null}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white hover:bg-[#2d3678] disabled:cursor-wait disabled:opacity-70"
                  >
                    {busy ? 'Sending…' : 'Confirm and email certificate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('closed')}
                    disabled={busy}
                    className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-70"
                  >
                    Close
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4">
                <p className="text-sm leading-relaxed text-gray-700">
                  {preview
                    ? 'This is a preview, so no certificate email is sent.'
                    : `Your certificate has been emailed to ${email}.`}
                </p>
                <button
                  type="button"
                  onClick={() => setMode('closed')}
                  className="mt-4 rounded-full bg-[#38438f] px-4 py-2 text-sm font-medium text-white hover:bg-[#2d3678]"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function gapLabel(item: Gap): string {
  const parts: string[] = []
  if (item.video) parts.push('the video is still to watch')
  if (item.clips === 1) parts.push('1 practice clip is still to listen to')
  if (item.clips > 1) parts.push(`${item.clips} practice clips are still to listen to`)
  return parts.join(', and ')
}

const CONFETTI_COLORS = ['#38438f', '#f6e4b0', '#7dcea0', '#f4d03f', '#ffffff', '#e97862', '#5dade2']

function ConfettiBurst() {
  const pieces = useMemo(() => {
    const reach = Math.hypot(window.innerWidth, window.innerHeight) * 0.7
    return Array.from({ length: 160 }, (_, index) => {
      const angle = Math.random() * Math.PI * 2
      const distance = reach * (0.2 + Math.random() * 0.8)
      return {
        id: index,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance - reach * 0.15,
        delay: Math.random() * 0.12,
        duration: 1.2 + Math.random() * 0.7,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        rotate: Math.random() * 360,
        width: 6 + Math.random() * 8,
        height: 8 + Math.random() * 12,
      }
    })
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      <style>{`
        @keyframes certificate-confetti {
          0% { opacity: 1; transform: translate(-50%, -50%) rotate(0deg) scale(1); }
          100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--rot)) scale(0.6); }
        }
      `}</style>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="absolute left-1/2 top-1/2"
          style={{
            width: piece.width,
            height: piece.height,
            background: piece.color,
            borderRadius: 2,
            animation: `certificate-confetti ${piece.duration}s ease-out ${piece.delay}s forwards`,
            ['--x' as string]: `${piece.x}px`,
            ['--y' as string]: `${piece.y}px`,
            ['--rot' as string]: `${piece.rotate}deg`,
          }}
        />
      ))}
    </div>
  )
}
