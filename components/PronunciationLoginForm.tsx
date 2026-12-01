'use client'

import { FormEvent, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function PronunciationLoginForm() {
  const searchParams = useSearchParams()
  const ready = searchParams.get('ready') === '1'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        product: 'pronunciation',
        redirect: false,
      })
      if (!result?.ok) {
        setError('That email or password was not recognised for this course.')
        setLoading(false)
        return
      }
      window.location.href = '/pronunciation'
    } catch {
      setError('The course could not be opened. Please try again.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="text-center text-lg font-semibold text-gray-900">Sign in</h2>
      {ready ? (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
          Your password is saved. Sign in to open the course.
        </p>
      ) : null}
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
      <label className="block text-sm text-gray-700">
        Password
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-[#38438f] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="text-center">
        <Link href="/pronunciation/forgot-password" className="text-sm text-[#38438f] hover:underline">
          Forgotten your password?
        </Link>
      </p>
    </form>
  )
}
