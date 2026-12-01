'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      console.log('Login result:', result)

      if (result?.error) {
        console.error('Login error:', result.error)
        setError(`Login failed: ${result.error}. Please check your credentials and try again.`)
        setLoading(false)
        return
      }

      if (result?.ok) {
        console.log('Login successful, redirecting...')
        // Wait a moment for session to be established, then redirect directly
        setTimeout(() => {
          // Check session and redirect based on role
          fetch('/api/auth/session')
            .then(res => res.json())
            .then(data => {
              console.log('Session data:', data)
              if (data?.user?.role === 'TEACHER') {
                window.location.href = '/teacher/dashboard'
              } else if (data?.user?.role === 'STUDENT') {
                window.location.href = '/student/dashboard'
              } else if (data?.user?.role === 'GUARDIAN') {
                window.location.href = '/family'
              } else if (data?.user?.role === 'LEARNER') {
                window.location.href = '/pronunciation'
              } else {
                window.location.href = '/dashboard-redirect'
              }
            })
            .catch(err => {
              console.error('Error checking session:', err)
              window.location.href = '/dashboard-redirect'
            })
        }, 500)
      } else {
        console.error('Login failed - no error but not ok:', result)
        setError('Login failed. Please check your credentials and try again.')
        setLoading(false)
      }
    } catch (err: any) {
      console.error('Login exception:', err)
      setError(`An error occurred: ${err.message || 'Unknown error'}. Please try again.`)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-md">
        {/* Brizzle Branding */}
        <div className="flex flex-col items-center mb-6">
          <div className="mb-4">
            <img
              src="/brizzle-logo.png"
              alt="Brizzle Logo"
              width={140}
              height={140}
              className="mx-auto"
            />
          </div>
          <h1 className="text-4xl font-extrabold text-center" style={{ color: '#38438f' }}>
            Brizzle E-Learning Platform
          </h1>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in to your account
          </p>
          <div className="mt-6">
            <img
              src="/images/TOEIC-authorized-provider-logo-green.png"
              alt="TOEIC Authorized Provider"
              className="h-24 mx-auto"
            />
          </div>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:z-10 sm:text-sm"
                onFocus={(e) => e.currentTarget.style.borderColor = '#38438f'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#d1d5db'}
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="relative">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 pr-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:z-10 sm:text-sm"
                onFocus={(e) => e.currentTarget.style.borderColor = '#38438f'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#d1d5db'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  setShowPassword(prev => !prev)
                }}
                onMouseDown={(e) => {
                  e.preventDefault()
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none z-10"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50"
              style={{ backgroundColor: '#38438f' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2d3569'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#38438f'}
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
          <div className="text-center">
            <Link
              href="/forgot-password"
              className="text-sm text-[#38438f] hover:underline"
            >
              Forgotten your password?
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

