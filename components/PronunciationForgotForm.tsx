'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'

export default function PronunciationForgotForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), product: 'pronunciation' }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'The email could not be sent.')
        setLoading(false)
        return
      }
      setSent(true)
    } catch {
      setError('The email could not be sent. Please try again.')
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="space-y-3 text-center">
        <h2 className="text-lg font-semibold text-gray-900">Check your email</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          If this address has the pronunciation course, a link to choose a new password is on its way.
        </p>
        <Link href="/pronunciation/login" className="text-sm text-[#38438f] hover:underline">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="text-center text-lg font-semibold text-gray-900">Choose a new password</h2>
      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <label className="block text-sm text-gray-700">
        Email address
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-[#38438f] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {loading ? 'Sending…' : 'Send the link'}
      </button>
      <p className="text-center">
        <Link href="/pronunciation/login" className="text-sm text-[#38438f] hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  )
}
