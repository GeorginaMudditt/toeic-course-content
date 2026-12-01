'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import FoodIcon from '@/components/FoodIcons'
import { ipaChart } from '@/lib/pronunciation-content'
import { foodBoldHint, foodLabel, foodSounds, type FoodSound } from '@/lib/food-sounds'

const chartSounds = [...ipaChart.vowels, ...ipaChart.diphthongs, ...ipaChart.consonants.flat()]
const foodsById = new Map(foodSounds.map((food) => [food.id, food]))

export default function FoodSoundSort() {
  const [order, setOrder] = useState<string[] | null>(null)
  const [placed, setPlaced] = useState<Record<string, string>>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null)
  const [overSound, setOverSound] = useState<string | null>(null)
  const [rejectSound, setRejectSound] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const gesture = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null)
  const placedRef = useRef(placed)
  placedRef.current = placed

  useLayoutEffect(() => {
    setOrder(shuffledIds())
  }, [])

  function restart() {
    setPlaced({})
    setSelectedId(null)
    setDrag(null)
    setOverSound(null)
    setRejectSound(null)
    setNote('')
    setOrder(shuffledIds())
  }

  function place(id: string, sound: string | null) {
    const food = foodsById.get(id)
    if (!food || !sound) return
    if (food.sound !== sound || placedRef.current[sound]) {
      setRejectSound(sound)
      setNote(`Try another symbol for ${foodLabel(food)}.`)
      window.setTimeout(() => setRejectSound((current) => (current === sound ? null : current)), 550)
      return
    }
    setPlaced((current) => ({ ...current, [sound]: id }))
    setSelectedId(null)
    setNote(`${foodLabel(food)} is on ${sound}.`)
  }

  function soundUnder(x: number, y: number): string | null {
    const hit = document.elementFromPoint(x, y)?.closest('[data-drop-sound]')
    return hit instanceof HTMLElement ? hit.dataset.dropSound || null : null
  }

  function onPointerDown(event: React.PointerEvent<HTMLButtonElement>, id: string) {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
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
  const dragging = drag ? foodsById.get(drag.id) : null

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="max-w-xl text-sm text-gray-600">
            Read the word. The highlighted letters are the sound to find. Drag the card onto that symbol, or tap the card and then tap the symbol.
          </p>
          <p className="mt-1 max-w-xl text-sm text-gray-500">
            Lisez le mot. Les lettres surlignées sont le son à trouver. Faites glisser la carte sur ce symbole, ou touchez la carte puis le symbole.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-[#38438f]">
            {placedCount} / {foodSounds.length}
          </p>
          <button
            type="button"
            onClick={restart}
            className="rounded-full border border-[#c5c9e4] bg-[#e8eaf6] px-3.5 py-1.5 text-sm font-medium text-[#38438f] hover:bg-[#d9dcf0]"
          >
            Start again
          </button>
        </div>
      </div>
      <p className="sr-only" role="status">
        {note}
      </p>
      {placedCount === foodSounds.length ? (
        <p className="rounded-2xl bg-[#e8eaf6] px-4 py-3 text-sm font-medium text-[#38438f]">
          Every food is on its sound.
        </p>
      ) : null}

      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {chartSounds.map((row) => {
          const food = placed[row.sound] ? foodsById.get(placed[row.sound]) : undefined
          const active = overSound === row.sound
          const rejected = rejectSound === row.sound
          return (
            <button
              key={row.sound}
              type="button"
              data-drop-sound={row.sound}
              onClick={() => selectedId && place(selectedId, row.sound)}
              aria-label={food ? `${row.sound}, ${foodLabel(food)}` : row.sound}
              className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-xl border px-1 py-1.5 ${
                food ? 'border-[#c5c9e4] bg-[#f7f8fc]' : 'border-dashed border-[#c5c9e4] bg-white'
              } ${active ? 'border-solid border-[#38438f] bg-[#e8eaf6]' : ''} ${
                rejected ? 'border-solid border-red-400 bg-red-50' : ''
              }`}
            >
              <span className={`font-semibold text-[#38438f] ${food ? 'text-xs' : 'text-base'}`}>{row.sound}</span>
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
              className={`flex w-[5.5rem] touch-none select-none flex-col items-center gap-1 rounded-xl border bg-white px-1.5 py-1.5 shadow-sm ${
                picked ? 'border-[#38438f] ring-2 ring-[#38438f]' : 'border-gray-200'
              } ${drag?.id === id ? 'opacity-40' : ''}`}
            >
              <FoodFace food={food} />
            </button>
          )
        })}
      </div>

      {dragging && drag ? (
        <div
          className="pointer-events-none fixed z-50 flex w-[5.5rem] flex-col items-center gap-1 rounded-xl border border-[#38438f] bg-white px-1.5 py-1.5 shadow-lg"
          style={{ left: drag.x, top: drag.y, transform: 'translate(-50%, -70%)' }}
        >
          <FoodFace food={dragging} />
        </div>
      ) : null}
    </section>
  )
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
