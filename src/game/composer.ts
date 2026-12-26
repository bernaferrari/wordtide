import { deal, links } from './deal.ts'
import { analyze, cells, conflicts } from './rules.ts'
import type { Level, Placement } from './types.ts'

export const modes = ['Classic', 'Fog', 'Linked Words', 'Star Map', 'Open Water'] as const
export type Draft = {
  id?: string
  title: string
  line: string
  words: string[]
  solution: Placement[]
  mode: (typeof modes)[number]
}

export function choices(line: string) {
  const tokens = line
    .trim()
    .split(/\s+/)
    .map(s => s.match(/^[^\p{L}]*([A-Za-z]{2,8})[^\p{L}]*$/u)?.[1]?.toUpperCase())
  return [...new Set(tokens.filter((w): w is string => !!w))]
}

export function selectWords(line: string) {
  const options = choices(line).sort((a, b) => Number(a.length < 3) - Number(b.length < 3))
  let best: string[] = []
  for (const root of options) {
    const group = [root]
    for (const s of group)
      for (const word of options) {
        if (group.length === 6) break
        if (!group.includes(word) && [...s].some(c => word.includes(c))) group.push(word)
      }
    if (group.length > best.length) best = group
  }
  return best.length >= 2 ? best : options.slice(0, 2)
}

// A neighboring pair of cells should only look like a word if they
// belong to one strip. Avoid pinched corners in the animated outline.
function clean(words: string[], board: Placement[]) {
  const dots = new Set<number>(),
    edges = new Set<number>()
  board.forEach((p, i) => {
    if (!p) return
    const path = cells(words[i], p)
    for (const [n, c] of path.entries()) {
      const k = (c.y + 12) * 32 + c.x + 12
      dots.add(k)
      if (n) edges.add(k * 2 + Number(p.vertical))
    }
  })
  for (const k of dots) {
    if (dots.has(k - 1) && !edges.has(k * 2)) return false
    if (dots.has(k - 32) && !edges.has(k * 2 + 1)) return false
    if (dots.has(k + 33) && !dots.has(k + 1) && !dots.has(k + 32)) return false
    if (dots.has(k + 31) && !dots.has(k - 1) && !dots.has(k + 32)) return false
  }
  return true
}

// Grow from the longest word in relative coordinates. Center only once
// we know the whole footprint, and bound work while the author is typing.
export function layoutsFor(words: string[]) {
  const options: Placement[][] = []
  if (words.length < 2) return options
  const n = words.length
  const board = Array<Placement>(n)
  const indices = words.map((_, i) => i).sort((a, b) => words[b].length - words[a].length)
  const first = indices[0]
  const seen = new Set<string>()
  let budget = 4000
  function grow(left: number) {
    if (--budget < 0 || options.length >= 24) return
    const dots = board.flatMap((p, i) => cells(words[i], p))
    const xs = dots.map(c => c.x),
      ys = dots.map(c => c.y)
    const x = Math.min(...xs),
      y = Math.min(...ys)
    const width = Math.max(...xs) - x + 1,
      height = Math.max(...ys) - y + 1
    if (width > 9 || height > 9 || !clean(words, board)) return
    const key = board.map(p => p.x + ',' + p.y + Number(p.vertical)).join('|')
    if (seen.has(key)) return
    seen.add(key)
    if (!left) {
      const result = board.map(p => ({
        ...p,
        x: p.x - x + Math.floor((9 - width) / 2),
        y: p.y - y + Math.floor((9 - height) / 2),
      }))
      options.push(
        result,
        result.map(p => ({ x: p.y, y: p.x, vertical: !p.vertical })),
      )
      return
    }
    for (const i of indices) {
      if (board[i]) continue
      for (const j of indices) {
        const anchor = board[j]
        if (!anchor) continue
        for (const [k, c] of cells(words[j], anchor).entries()) {
          for (let at = 0; at < words[i].length; at++) {
            if (budget < 0 || options.length >= 24) return
            if (words[j][k] !== words[i][at]) continue
            const p = {
              x: c.x - (anchor.vertical ? at : 0),
              y: c.y - (anchor.vertical ? 0 : at),
              vertical: !anchor.vertical,
            }
            if (board.some((q, b) => conflicts(words[i], p, words[b], q))) continue
            board[i] = p
            grow(left - 1)
            delete board[i]
          }
        }
      }
    }
  }
  board[first] = { x: 0, y: 0, vertical: false }
  grow(n - 1)
  return options
}

export function arrange(words: string[], current?: Placement[]) {
  const options = layoutsFor(words)
  if (options.length) {
    const idx = options.findIndex(o => JSON.stringify(o) === JSON.stringify(current))
    return options[(idx + 1) % options.length]
  }
  return words.map((s, i) => ({
    x: Math.floor((9 - s.length) / 2),
    y: Math.floor((9 - words.length) / 2) + i,
    vertical: false,
  }))
}

export function draftFor(line: string): Draft {
  const words = selectWords(line)
  // Give the entire connected set a chance before dropping a piece from
  // a crowded layout. The remaining tokens stay selectable in the editor.
  while (words.length > 2) {
    const solution = layoutsFor(words)[0]
    if (solution) return { line, title: '', words, solution, mode: 'Classic' }
    words.pop()
  }
  return { line, title: '', words, solution: arrange(words), mode: 'Classic' }
}

export function makePuzzle(draft: Draft): Level | string {
  const { mode, words, solution } = draft
  const line = draft.line.trim().replace(/\s+/g, ' ')
  if (!line) return 'Write a message to reveal at the end.'
  if (words.length < 2) return 'Choose at least two words of 2–8 letters.'
  if (words.length > 6 || new Set(words).size !== words.length || !words.every(w => choices(line).includes(w)))
    return 'Select up to six different words from your message.'
  if (mode === 'Linked Words' && words.length < 3) return 'Choose at least three words to link a pair.'
  const base: Level = {
    title: draft.title.trim() || 'A Letter',
    line,
    words,
    solution,
    start: solution,
    fixed: [],
    custom: true,
  }
  const isolated = words.find(a => !words.some(b => b !== a && [...a].some(letter => b.includes(letter))))
  if (isolated) return isolated + ' shares no letters with the other pieces.'
  if (!analyze({ ...base, openWater: true }, solution).won)
    return 'Cross all the words at matching letters, or try another selection.'
  if (!clean(words, solution)) return 'Leave a space between words that don’t cross.'
  if (mode === 'Linked Words') {
    const pairs = links(words, solution)
    for (const linked of pairs) {
      const start = deal({ ...base, linked })
      if (start) return { ...base, start, linked }
    }
    return 'The pair needs more room. Try another shape or fewer words.'
  }
  if (mode === 'Fog') base.fog = true
  if (mode === 'Star Map') base.stars = analyze(base, solution).crossings
  if (mode === 'Open Water') base.openWater = true
  const longest = words.map((_, i) => i).sort((a, b) => words[b].length - words[a].length)
  const options = longest.map(i => [i])
  if (!base.stars) options.unshift([])
  for (const starters of options) {
    const start = deal(base, starters)
    if (start) return { ...base, start }
  }
  return 'There’s no room for loose words. Try another shape or fewer words.'
}

// Files and browser storage carry only the author's message and design.
// Recreate all gameplay state locally, including the deal and win rules.
export function readDraft(value: unknown): Draft | undefined {
  if (!value || typeof value !== 'object') return
  const { title, line, mode, words, solution } = value as Draft
  if (
    typeof title !== 'string' ||
    title.length > 18 ||
    typeof line !== 'string' ||
    line.length > 110 ||
    !modes.includes(mode)
  )
    return
  if (
    !Array.isArray(words) ||
    words.length < 2 ||
    words.length > 6 ||
    !Array.isArray(solution) ||
    words.length !== solution.length
  )
    return
  if (!words.every(w => typeof w === 'string' && /^[A-Z]{2,8}$/.test(w))) return
  if (!solution.every(p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && typeof p.vertical === 'boolean'))
    return
  const draft = { title, line, mode, words, solution: solution.map(({ x, y, vertical }) => ({ x, y, vertical })) }
  if (typeof makePuzzle(draft) !== 'string') return draft
}
