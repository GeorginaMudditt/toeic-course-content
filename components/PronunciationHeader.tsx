'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { signOut } from 'next-auth/react'
import { searchPronunciationCourse, type PronunciationSearchHit } from '@/lib/pronunciation-search'

export default function PronunciationHeader({
  preview = false,
}: {
  preview?: boolean
}) {
  const router = useRouter()
  const searchId = useId()
  const searchRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const results = searchPronunciationCourse(query)

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!searchRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  function choose() {
    setQuery('')
    setOpen(false)
  }

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4">
        <Link href="/pronunciation" className="flex min-w-0 items-center gap-3">
          <img src="/brizzle-logo.png" alt="" className="h-10 w-10 shrink-0" />
          <span className="text-base font-semibold leading-tight text-[#38438f] sm:text-lg">Brizzle</span>
        </Link>

        <div ref={searchRef} className="relative order-last w-full sm:order-none sm:w-56 sm:flex-1">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              const first = results[0]
              if (!first) return
              choose()
              router.push(`/pronunciation/lessons/${first.lessonId}`)
            }}
          >
            <label htmlFor={searchId} className="sr-only">
              Search this pronunciation course
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              placeholder="Search sounds or words"
              autoComplete="off"
              onChange={(event) => {
                setQuery(event.target.value)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setOpen(false)
                  return
                }
                if (event.key !== 'Enter') return
                event.preventDefault()
                const first = results[0]
                if (!first) return
                choose()
                router.push(`/pronunciation/lessons/${first.lessonId}`)
              }}
              className="w-full rounded-full border border-gray-300 bg-gray-50 px-4 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#38438f] focus:bg-white"
            />
          </form>
          {open && query.trim().length >= 2 ? (
            <div className="absolute left-0 right-0 z-20 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
              {results.length > 0 ? (
                <ul>
                  {results.map((hit) => (
                    <li key={hit.lessonId}>
                      <SearchResult hit={hit} onChoose={choose} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-3 text-sm text-gray-500">No matches in this course.</p>
              )}
            </div>
          ) : null}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-3 text-sm sm:gap-4">
          {preview ? (
            <Link href="/teacher/pronunciation" className="whitespace-nowrap text-[#38438f] hover:underline">
              Free access
            </Link>
          ) : (
            <Link href="/pronunciation/password" className="whitespace-nowrap text-gray-600 hover:text-[#38438f]">
              Password
            </Link>
          )}
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: preview ? '/login' : '/pronunciation/login' })}
            className="whitespace-nowrap text-gray-600 hover:text-[#38438f]"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}

function SearchResult({ hit, onChoose }: { hit: PronunciationSearchHit; onChoose: () => void }) {
  return (
    <Link
      href={`/pronunciation/lessons/${hit.lessonId}`}
      onClick={onChoose}
      className="block px-4 py-3 hover:bg-[#f7f8fc]"
    >
      <span className="block text-sm font-medium text-gray-900">{hit.lessonTitle}</span>
      <span className="mt-0.5 block text-xs text-gray-500">{hit.snippet}</span>
    </Link>
  )
}
