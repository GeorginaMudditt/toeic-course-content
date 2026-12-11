/**
 * Drag or click across a straight line of letters to find a name.
 * Mounted from WorksheetViewer because scripts inside resource HTML do not run.
 *
 * Markup: [data-wordsearch] with [data-ws-cell], [data-wordsearch-word], and
 * optional [data-wordsearch-reveal] / [data-wordsearch-reset] buttons.
 */

type Cell = { r: number; c: number }

const DIRS: Array<[number, number]> = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]

export function lineBetween(start: Cell, end: Cell): Cell[] | null {
  const dr = end.r - start.r
  const dc = end.c - start.c
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null
  const steps = Math.max(Math.abs(dr), Math.abs(dc))
  const stepR = dr === 0 ? 0 : Math.sign(dr)
  const stepC = dc === 0 ? 0 : Math.sign(dc)
  const cells: Cell[] = []
  for (let i = 0; i <= steps; i += 1) {
    cells.push({ r: start.r + stepR * i, c: start.c + stepC * i })
  }
  return cells
}

function keyOf(cell: Cell): string {
  return `${cell.r},${cell.c}`
}

function normalizeWord(value: string): string {
  return value.toUpperCase().replace(/[^A-Z]/g, '')
}

export function findWord(grid: string[][], word: string): Cell[] | null {
  const target = normalizeWord(word)
  if (!target || grid.length === 0) return null
  const rows = grid.length
  const cols = grid[0].length
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      for (const [dr, dc] of DIRS) {
        const cells: Cell[] = []
        let ok = true
        for (let i = 0; i < target.length; i += 1) {
          const rr = r + dr * i
          const cc = c + dc * i
          if (rr < 0 || cc < 0 || rr >= rows || cc >= cols || grid[rr][cc] !== target[i]) {
            ok = false
            break
          }
          cells.push({ r: rr, c: cc })
        }
        if (ok) return cells
      }
    }
  }
  return null
}

export function mountWordSearch(root: HTMLElement): () => void {
  const boardCandidate = root.matches('[data-wordsearch]')
    ? root
    : root.querySelector<HTMLElement>('[data-wordsearch]')
  if (!boardCandidate || boardCandidate.getAttribute('data-wordsearch-mounted') === 'true') {
    return () => undefined
  }
  const board: HTMLElement = boardCandidate
  board.setAttribute('data-wordsearch-mounted', 'true')

  const cellEls = Array.from(board.querySelectorAll<HTMLElement>('[data-ws-cell]'))
  const wordEls = Array.from(board.querySelectorAll<HTMLElement>('[data-wordsearch-word]'))
  const statusEl = board.querySelector<HTMLElement>('[data-wordsearch-status]')
  const revealBtn = board.querySelector<HTMLButtonElement>('[data-wordsearch-reveal]')
  const resetBtn = board.querySelector<HTMLButtonElement>('[data-wordsearch-reset]')

  const byKey = new Map<string, HTMLElement>()
  let maxR = 0
  let maxC = 0
  cellEls.forEach((el) => {
    const r = Number(el.getAttribute('data-r'))
    const c = Number(el.getAttribute('data-c'))
    byKey.set(keyOf({ r, c }), el)
    maxR = Math.max(maxR, r)
    maxC = Math.max(maxC, c)
  })

  const grid: string[][] = []
  for (let r = 0; r <= maxR; r += 1) {
    grid[r] = []
    for (let c = 0; c <= maxC; c += 1) {
      const el = byKey.get(keyOf({ r, c }))
      grid[r][c] = (el?.getAttribute('data-letter') || el?.textContent || '').trim().toUpperCase()
    }
  }

  const foundWords = new Set<string>()
  let anchor: Cell | null = null
  let dragOrigin: Cell | null = null
  let dragMoved = false
  let activePointer: number | null = null

  function cellFromElement(target: EventTarget | null): Cell | null {
    const el = target instanceof Element ? target.closest<HTMLElement>('[data-ws-cell]') : null
    if (!el || !board.contains(el)) return null
    return { r: Number(el.getAttribute('data-r')), c: Number(el.getAttribute('data-c')) }
  }

  function cellFromPoint(x: number, y: number): Cell | null {
    const hit = document.elementFromPoint(x, y)
    return cellFromElement(hit)
  }

  function paintPending(cells: Cell[] | null) {
    cellEls.forEach((el) => el.classList.remove('is-pending'))
    cells?.forEach((cell) => byKey.get(keyOf(cell))?.classList.add('is-pending'))
  }

  function updateStatus() {
    if (!statusEl) return
    const total = wordEls.length
    const found = foundWords.size
    statusEl.textContent =
      found === 0
        ? `${total} names to find`
        : found === total
          ? `You found all ${total} names.`
          : `${found} of ${total} names found`
  }

  function markFound(label: string, cells: Cell[]) {
    const normalized = normalizeWord(label)
    if (foundWords.has(normalized)) return
    foundWords.add(normalized)
    cells.forEach((cell) => byKey.get(keyOf(cell))?.classList.add('is-found'))
    wordEls.forEach((el) => {
      if (normalizeWord(el.getAttribute('data-wordsearch-word') || el.textContent || '') === normalized) {
        el.classList.add('is-found')
      }
    })
    updateStatus()
  }

  function lettersOf(cells: Cell[]): string {
    return cells.map((cell) => grid[cell.r]?.[cell.c] || '').join('')
  }

  function unusedMatch(letters: string): string | null {
    const forward = letters
    const backward = letters.split('').reverse().join('')
    for (const el of wordEls) {
      const label = el.getAttribute('data-wordsearch-word') || el.textContent || ''
      const normalized = normalizeWord(label)
      if (!normalized || foundWords.has(normalized)) continue
      if (normalized === forward || normalized === backward) return label
    }
    return null
  }

  function tryCommit(start: Cell, end: Cell): boolean {
    const cells = lineBetween(start, end)
    if (!cells || cells.length < 2) return false
    const match = unusedMatch(lettersOf(cells))
    if (!match) return false
    markFound(match, cells)
    return true
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return
    const cell = cellFromElement(event.target)
    if (!cell) return
    event.preventDefault()
    dragOrigin = cell
    dragMoved = false
    activePointer = event.pointerId
    board.setPointerCapture(event.pointerId)
    const start = anchor ?? cell
    paintPending(lineBetween(start, cell))
  }

  function onPointerMove(event: PointerEvent) {
    if (activePointer !== event.pointerId || !dragOrigin) return
    const cell = cellFromPoint(event.clientX, event.clientY)
    if (!cell) return
    if (cell.r !== dragOrigin.r || cell.c !== dragOrigin.c) dragMoved = true
    const start = dragMoved ? dragOrigin : (anchor ?? dragOrigin)
    paintPending(lineBetween(start, cell) ?? [start])
  }

  function onPointerUp(event: PointerEvent) {
    if (activePointer !== event.pointerId || !dragOrigin) return
    const end = cellFromPoint(event.clientX, event.clientY) ?? dragOrigin
    const origin = dragOrigin
    dragOrigin = null
    activePointer = null
    if (board.hasPointerCapture(event.pointerId)) board.releasePointerCapture(event.pointerId)

    if (dragMoved) {
      tryCommit(origin, end)
      anchor = null
      paintPending(null)
      return
    }

    if (anchor && anchor.r === end.r && anchor.c === end.c) {
      anchor = null
      paintPending(null)
      return
    }

    if (anchor && tryCommit(anchor, end)) {
      anchor = null
      paintPending(null)
      return
    }

    anchor = end
    paintPending([end])
  }

  function onReveal() {
    wordEls.forEach((el) => {
      const label = el.getAttribute('data-wordsearch-word') || el.textContent || ''
      if (foundWords.has(normalizeWord(label))) return
      const cells = findWord(grid, label)
      if (cells) markFound(label, cells)
    })
    anchor = null
    paintPending(null)
  }

  function onReset() {
    foundWords.clear()
    anchor = null
    dragOrigin = null
    dragMoved = false
    cellEls.forEach((el) => el.classList.remove('is-found', 'is-pending'))
    wordEls.forEach((el) => el.classList.remove('is-found'))
    updateStatus()
  }

  board.addEventListener('pointerdown', onPointerDown)
  board.addEventListener('pointermove', onPointerMove)
  board.addEventListener('pointerup', onPointerUp)
  board.addEventListener('pointercancel', onPointerUp)
  revealBtn?.addEventListener('click', onReveal)
  resetBtn?.addEventListener('click', onReset)
  updateStatus()

  return () => {
    board.removeEventListener('pointerdown', onPointerDown)
    board.removeEventListener('pointermove', onPointerMove)
    board.removeEventListener('pointerup', onPointerUp)
    board.removeEventListener('pointercancel', onPointerUp)
    revealBtn?.removeEventListener('click', onReveal)
    resetBtn?.removeEventListener('click', onReset)
    board.removeAttribute('data-wordsearch-mounted')
  }
}
