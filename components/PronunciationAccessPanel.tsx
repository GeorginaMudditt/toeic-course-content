'use client'

import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { PRONUNCIATION_PACKAGES, type GiftedLearner } from '@/lib/pronunciation-types'

function formatMinutes(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  if (minutes < 60) return remainder ? `${minutes}m ${remainder}s` : `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins ? `${hours}h ${mins}m` : `${hours}h`
}

function formatDay(value: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export default function PronunciationAccessPanel() {
  const [learners, setLearners] = useState<GiftedLearner[]>([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  async function loadLearners() {
    const response = await fetch('/api/pronunciation/gift')
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Could not load invited learners')
    setLearners(data.learners || [])
  }

  useEffect(() => {
    loadLearners().catch((err: Error) => setError(err.message))
  }, [])

  async function giveAccess(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/pronunciation/gift', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not give access')
      setName('')
      setEmail('')
      setNotice(data.emailWarning || 'Access email sent. They will set their own password.')
      await loadLearners()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not give access')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-8 space-y-10">
      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p> : null}

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-gray-900">Free access</h2>
          <Link href="/pronunciation" className="text-sm text-[#38438f] hover:underline">
            Preview the course
          </Link>
        </div>
        <p className="mt-2 text-sm text-gray-600">
          Use a new email address, including for former students. If that person already has a Brizzle login, this
          course stays separate and the invitation will not be added to their student portal.
        </p>
        <form onSubmit={giveAccess} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name"
            className="rounded-md border border-gray-300 px-3 py-2"
            required
          />
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            className="rounded-md border border-gray-300 px-3 py-2"
            required
          />
          <button type="submit" disabled={busy} className="rounded-md bg-[#38438f] px-4 py-2 text-sm text-white">
            Send access
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-xl font-semibold text-gray-900">Tester progress</h2>
        <p className="mt-2 text-sm text-gray-600">
          Video and practice ticks, plus listening time by section. Time is counted while media is playing, so it
          helps set the “About X minutes” labels.
        </p>
        <ul className="mt-4 divide-y divide-gray-100">
          {learners.map((learner) => {
            const open = openId === learner.enrolmentId
            return (
              <li key={learner.enrolmentId} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : learner.enrolmentId)}
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <span>
                    <span className="block font-medium text-gray-900">{learner.name}</span>
                    <span className="block text-sm text-gray-600">{learner.email}</span>
                    <span className="mt-1 block text-sm text-gray-500">
                      {learner.completedLessons} of {learner.requiredLessons} videos · {learner.completedClips} of{' '}
                      {learner.requiredClips} clips · {formatMinutes(learner.watchedSeconds)} listened
                      {learner.courseCompleted ? ' · Course finished' : ''}
                      {learner.certificateRequestedAt ? ' · Certificate requested' : ''}
                    </span>
                    <span className="mt-1 block text-xs text-gray-400">
                      {learner.source === 'TEST' ? 'Website tester' : 'Invited'} · invited {formatDay(learner.invitedAt)}
                      {learner.lastActivityAt ? ` · last active ${formatDay(learner.lastActivityAt)}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-[#38438f]">{open ? 'Hide' : 'Sections'}</span>
                </button>
                {open ? (
                  <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-gray-50 text-gray-500">
                        <tr>
                          <th className="px-3 py-2 font-medium">Section</th>
                          <th className="px-3 py-2 font-medium">Videos</th>
                          <th className="px-3 py-2 font-medium">Clips</th>
                          <th className="px-3 py-2 font-medium">Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {learner.modules.map((module) => (
                          <tr key={module.moduleId} className="border-t border-gray-100">
                            <td className="px-3 py-2 text-gray-900">{module.title}</td>
                            <td className="px-3 py-2 text-gray-600">
                              {module.completedLessons}/{module.requiredLessons}
                            </td>
                            <td className="px-3 py-2 text-gray-600">
                              {module.completedClips}/{module.requiredClips}
                            </td>
                            <td className="px-3 py-2 text-gray-600">{formatMinutes(module.watchedSeconds)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-gray-200 bg-gray-50 font-medium">
                          <td className="px-3 py-2 text-gray-900">Total</td>
                          <td className="px-3 py-2 text-gray-700">
                            {learner.completedLessons}/{learner.requiredLessons}
                          </td>
                          <td className="px-3 py-2 text-gray-700">
                            {learner.completedClips}/{learner.requiredClips}
                          </td>
                          <td className="px-3 py-2 text-gray-700">{formatMinutes(learner.watchedSeconds)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </li>
            )
          })}
          {learners.length === 0 ? <li className="py-3 text-sm text-gray-500">No one has been invited yet.</li> : null}
        </ul>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-xl font-semibold text-gray-900">Draft prices</h2>
        <p className="mt-2 text-sm text-gray-600">
          Saved for later. Nothing is on sale yet. Company admins will be able to use one of their own seats.
        </p>
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-gray-500">
              <th className="py-2 font-medium">Package</th>
              <th className="py-2 font-medium">Seats</th>
              <th className="py-2 font-medium">Price</th>
            </tr>
          </thead>
          <tbody>
            {PRONUNCIATION_PACKAGES.map((item) => (
              <tr key={item.id} className="border-b border-gray-100">
                <td className="py-2">{item.label}</td>
                <td className="py-2">{item.seats}</td>
                <td className="py-2">€{item.priceEur}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
