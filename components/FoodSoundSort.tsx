'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import FoodIcon from '@/components/FoodIcons'
import { ipaChart } from '@/lib/pronunciation-content'
import { foodBoldHint, foodLabel, foodSounds, type FoodSound } from '@/lib/food-sounds'

const chartSounds = [...ipaChart.vowels, ...ipaChart.diphthongs, ...ipaChart.consonants.flat()]
const foodsById = new Map(foodSounds.map((food) => [food.id, food]))

type Mark = 'correct' | 'incorrect'

export default function FoodSoundSort({ onSolved }: { onSolved?: (solved: boolean) => void }) {
  const [order, setOrder] = useState<string[] | null>(null)
  const [placed, setPlaced] = useState<Record<string, string>>({})
  const [marks, setMarks] = useState<Record<string, Mark>>({})
  const [checked, setChecked] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null)
  const [overSound, setOverSound] = useState<string | null>(null)
  const gesture = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null)
  const [confetti, setConfetti] = useState(0)
  const placedRef = useRef(placed)
  const marksRef = useRef(marks)
  const onSolvedRef = useRef(onSolved)
  const wasSolved = useRef(false)
  placedRef.current = placed
  marksRef.current = marks
  onSolvedRef.current = onSolved

  useLayoutEffect(() => {
    setOrder(shuffledIds())
  }, [])

  function restart() {
    setPlaced({})
    setMarks({})
    setChecked(false)
    setSelectedId(null)
    setDrag(null)
    setOverSound(null)
    setOrder(shuffledIds())
  }

  function place(id: string, sound: string | null) {
    const food = foodsById.get(id)
    if (!food || !sound) return
    const current = placedRef.current
    if (current[sound] && marksRef.current[sound] === 'correct' && current[sound] !== id) return
    if (current[sound] === id) {
      setSelectedId(null)
      return
    }
    const next = { ...current }
    for (const key of Object.keys(next)) {
      if (next[key] === id) delete next[key]
    }
    next[sound] = id
    setPlaced(next)
    setMarks((existing) => {
      const updated = { ...existing }
      for (const key of Object.keys(current)) {
        if (current[key] === id) delete updated[key]
      }
      delete updated[sound]
      return updated
    })
    setSelectedId(null)
  }

  function takeOff(sound: string) {
    if (marksRef.current[sound] === 'correct') return
    if (!placedRef.current[sound]) return
    setPlaced((current) => {
      const next = { ...current }
      delete next[sound]
      return next
    })
    setMarks((current) => {
      if (!current[sound]) return current
      const next = { ...current }
      delete next[sound]
      return next
    })
  }

  function checkAnswers() {
    const next: Record<string, Mark> = {}
    for (const [sound, id] of Object.entries(placedRef.current)) {
      const food = foodsById.get(id)
      if (!food) continue
      next[sound] = food.sound === sound ? 'correct' : 'incorrect'
    }
    setMarks(next)
    setChecked(true)
    setSelectedId(null)
  }

  function soundUnder(x: number, y: number): string | null {
    const hit = document.elementFromPoint(x, y)?.closest('[data-drop-sound]')
    return hit instanceof HTMLElement ? hit.dataset.dropSound || null : null
  }

  function onPointerDown(event: React.PointerEvent<HTMLButtonElement>, id: string) {
    if (event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // A pointer that has already ended cannot be captured.
    }
    gesture.current = { id, x: event.clientX, y: event.clientY, moved: false }
  }

  function onPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const current = gesture.current
    if (!current) return
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 6) return
    current.moved = true
    setDrag({ id: current.id, x: event.clientX, y: event.clientY })
    setOverSound(soundUnder(event.clientX, event.clientY))
  }

  function onPointerUp(event: React.PointerEvent<HTMLButtonElement>) {
    const current = gesture.current
    gesture.current = null
    if (!current) return
    if (!current.moved) {
      setSelectedId((selected) => (selected === current.id ? null : current.id))
      setDrag(null)
      setOverSound(null)
      return
    }
    place(current.id, soundUnder(event.clientX, event.clientY))
    setDrag(null)
    setOverSound(null)
  }

  const placedIds = new Set(Object.values(placed))
  const placedCount = placedIds.size
  const correctCount = Object.values(marks).filter((mark) => mark === 'correct').length
  const incorrectCount = Object.values(marks).filter((mark) => mark === 'incorrect').length
  const dragging = drag ? foodsById.get(drag.id) : null
  const unmarked = placedCount - correctCount - incorrectCount
  const solved = checked && incorrectCount === 0 && unmarked === 0 && placedCount === foodSounds.length
  const feedback = checked ? feedbackFor(placedCount, correctCount, incorrectCount, unmarked) : null

  useEffect(() => {
    onSolvedRef.current?.(solved)
    if (solved && !wasSolved.current) setConfetti((count) => count + 1)
    wasSolved.current = solved
  }, [solved])

  return (
    <section className="overflow-hidden rounded-3xl border border-[#f0b89a] bg-[#f6e4b0] shadow-sm">
      <div className="relative">
        <img
          src="/images/pronunciation/kitchen-challenge.jpg"
          alt=""
          className="h-44 w-full object-cover object-[18%_center] sm:h-56"
        />
        <div className="absolute right-3 top-3 flex flex-col items-end gap-2 sm:right-5 sm:top-5">
          <h2 className="rounded-2xl bg-[#fff8ea]/95 px-4 py-2 text-2xl font-bold tracking-tight text-[#d4654f] shadow-sm sm:text-3xl">
            Kitchen Challenge
          </h2>
          <p className="rounded-full bg-[#e97862] px-3 py-1 text-sm font-bold text-white shadow-sm">
            {placedCount} / {foodSounds.length}
          </p>
        </div>
      </div>

      <div className="space-y-5 bg-[#f6e4b0] px-3 py-4 sm:px-4 sm:py-5">
      {feedback ? (
        <p className="rounded-2xl bg-[#fff8ea] px-4 py-3 text-sm font-medium text-[#9a4a38] shadow-sm" role="status">
          {feedback}
        </p>
      ) : (
        <p className="sr-only" role="status">
          {placedCount} of {foodSounds.length} cards placed.
        </p>
      )}

      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {chartSounds.map((row) => {
          const food = placed[row.sound] ? foodsById.get(placed[row.sound]) : undefined
          const mark = marks[row.sound]
          const active = overSound === row.sound
          const removable = Boolean(food) && mark !== 'correct'
          const tone =
            mark === 'correct'
              ? 'border-solid border-green-700 bg-green-50'
              : mark === 'incorrect'
                ? 'border-solid border-red-400 bg-red-50'
                : 'border-[#f0c48a] bg-[#fff8ea]'
          return (
            <button
              key={row.sound}
              type="button"
              data-drop-sound={row.sound}
              onClick={() => {
                if (selectedId) {
                  place(selectedId, row.sound)
                  return
                }
                if (removable) takeOff(row.sound)
              }}
              aria-label={cellLabel(row.sound, food, mark)}
              className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-xl border px-1 py-1.5 shadow-sm ${tone} ${
                active ? 'border-solid border-[#d4654f] bg-[#fff1d6]' : ''
              }`}
            >
              <span className={`font-semibold text-[#c45b4a] ${food ? 'text-xs' : 'text-base'}`}>{row.sound}</span>
              {food ? <FoodFace food={food} compact /> : null}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(order || []).filter((id) => !placedIds.has(id)).map((id) => {
          const food = foodsById.get(id)
          if (!food) return null
          const picked = selectedId === id
          return (
            <button
              key={id}
              type="button"
              aria-pressed={picked}
              aria-label={`${foodLabel(food)}. Highlighted letters: ${foodBoldHint(food)}`}
              onPointerDown={(event) => onPointerDown(event, id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => {
                gesture.current = null
                setDrag(null)
                setOverSound(null)
              }}
              className={`flex w-[5.5rem] touch-none select-none flex-col items-center gap-1 rounded-xl border bg-[#fff8ea] px-1.5 py-1.5 shadow-sm ${
                picked ? 'border-[#d4654f] ring-2 ring-[#e97862]' : 'border-[#f0c48a]'
              } ${drag?.id === id ? 'opacity-40' : ''}`}
            >
              <FoodFace food={food} />
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={checkAnswers}
          className="rounded-full bg-[#e97862] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#d4654f]"
        >
          Check answers
        </button>
        <button
          type="button"
          onClick={restart}
          className="rounded-full border border-[#f0c48a] bg-[#fff8ea] px-3.5 py-1.5 text-sm font-bold text-[#c45b4a] shadow-sm hover:bg-[#fff1d6]"
        >
          Start again
        </button>
      </div>
      </div>

      {confetti > 0 ? <ConfettiBurst key={confetti} /> : null}

      {dragging && drag ? (
        <div
          className="pointer-events-none fixed z-50 flex w-[5.5rem] flex-col items-center gap-1 rounded-xl border border-[#e97862] bg-[#fff8ea] px-1.5 py-1.5 shadow-lg"
          style={{ left: drag.x, top: drag.y, transform: 'translate(-50%, -70%)' }}
        >
          <FoodFace food={dragging} />
        </div>
      ) : null}
    </section>
  )
}

function feedbackFor(placedCount: number, correctCount: number, incorrectCount: number, unmarked: number): string {
  if (placedCount === 0) return 'Put some cards on the grid, then check.'
  if (incorrectCount === 0 && unmarked === 0 && placedCount === foodSounds.length) return 'Every food is on its sound.'
  if (incorrectCount === 0 && unmarked === 0) {
    const left = foodSounds.length - placedCount
    return `Those are on the right sound. ${left} still to place.`
  }
  if (incorrectCount === 0) return 'Check again when you are ready.'
  const again = unmarked > 0 ? ' Check again when you are ready.' : ''
  return `${correctCount} of ${placedCount} are on the right sound. Take the red cards off and try those again.${again}`
}

const CONFETTI_COLORS = ['#e97862', '#f6e4b0', '#7dcea0', '#5dade2', '#f4d03f', '#ffffff', '#d4654f', '#f5b7b1']

function ConfettiBurst() {
  const pieces = useMemo(() => {
    const reach = Math.hypot(window.innerWidth, window.innerHeight) * 0.72
    return Array.from({ length: 180 }, (_, index) => {
      const angle = Math.random() * Math.PI * 2
      const distance = reach * (0.25 + Math.random() * 0.75)
      return {
        id: index,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        delay: Math.random() * 0.08,
        duration: 1.15 + Math.random() * 0.7,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        rotate: Math.random() * 360,
        width: 7 + Math.random() * 8,
        height: 9 + Math.random() * 12,
        round: Math.random() > 0.65,
      }
    })
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      <style>{`
        @keyframes kitchen-confetti {
          0% { opacity: 1; transform: translate(-50%, -50%) rotate(0deg) scale(1); }
          100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--rot)) scale(0.65); }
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
            borderRadius: piece.round ? '999px' : '2px',
            ['--x' as string]: `${piece.x}px`,
            ['--y' as string]: `${piece.y}px`,
            ['--rot' as string]: `${piece.rotate + 540}deg`,
            animation: `kitchen-confetti ${piece.duration}s ease-out ${piece.delay}s forwards`,
          }}
        />
      ))}
    </div>
  )
}

function cellLabel(sound: string, food: FoodSound | undefined, mark: Mark | undefined): string {
  if (!food) return sound
  const name = foodLabel(food)
  if (mark === 'correct') return `${sound}, ${name}, correct`
  if (mark === 'incorrect') return `${sound}, ${name}, incorrect. Take this card off.`
  return `${sound}, ${name}. Take this card off.`
}

function FoodFace({ food, compact = false }: { food: FoodSound; compact?: boolean }) {
  return (
    <>
      <span className={`flex items-center justify-center ${compact ? 'mt-0.5 h-7 w-7' : 'h-10 w-10'}`}>
        <FoodIcon id={food.id} />
      </span>
      <span className={`text-center font-medium leading-tight text-gray-900 ${compact ? 'text-[11px]' : 'text-xs'}`}>
        {food.parts.map((part, index) =>
          part.bold ? (
            <span key={index} className="rounded-[3px] bg-[#ffe14a] px-[3px] font-extrabold text-[#1a1d36]">
              {part.text}
            </span>
          ) : (
            <span key={index}>{part.text}</span>
          )
        )}
      </span>
    </>
  )
}

function shuffledIds(): string[] {
  const ids = foodSounds.map((food) => food.id)
  for (let index = ids.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    const current = ids[index]
    ids[index] = ids[swap]
    ids[swap] = current
  }
  return ids
}
