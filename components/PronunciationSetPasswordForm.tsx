'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function PronunciationSetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const [ready, setReady] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!token) {
      setInvalid(true)
      setReady(true)
      return
    }
    let cancelled = false
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return
        setInvalid(data?.product !== 'pronunciation')
        setReady(true)
      })
      .catch(() => {
        if (cancelled) return
        setInvalid(true)
        setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!token) {
      setInvalid(true)
      return
    }
    if (password.length < 6) {
      setError('Use at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Those passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'This link could not be used. Request a new one.')
        setLoading(false)
        return
      }
      router.push('/pronunciation/login?ready=1')
    } catch {
      setError('The password could not be saved. Please try again.')
      setLoading(false)
    }
  }

  if (!ready) {
    return <p className="text-center text-sm text-gray-600">Opening your course link…</p>
  }

  if (invalid) {
    return (
      <div className="space-y-3 text-center">
        <h2 className="text-lg font-semibold text-gray-900">This link is not ready</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          It may have expired. Request a new password link for this course.
        </p>
        <Link href="/pronunciation/forgot-password" className="text-sm text-[#38438f] hover:underline">
          Forgotten your password?
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="text-center text-lg font-semibold text-gray-900">Choose your password</h2>
      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <label className="block text-sm text-gray-700">
        Password
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
        />
      </label>
      <label className="block text-sm text-gray-700">
        Confirm password
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
        />
      </label>
      <p className="text-sm text-gray-500">Minimum 6 characters.</p>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-[#38438f] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {loading ? 'Saving…' : 'Save password'}
      </button>
    </form>
  )
}
