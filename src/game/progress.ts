import { dayIndex, reading, week } from './daily.ts'
import { intact } from './pieces.ts'
import { freePlay } from './freeplay.ts'
import { alternate, cut, daily, levels } from './levels.ts'
import { analyze, canPlace } from './rules.ts'
import type { Level, Placement } from './types.ts'

// Keep the original key so returning players retain their games and preferences.
const storageKey = daily
  ? 'wordtide.blue-trail.1'
  : cut
    ? 'wordtide.cut.1'
    : alternate
      ? 'letterdrift.variations.1'
      : 'wordtide.progress.1'
const defaults = { music: 50, effects: 70 }
const edition = 'last-bite'
const newLayouts = new Set([11, 22, 25, 29, 36, 39, 43, 44])
const revisedBoards = new Set([5, 16, 20, 31, 33, 46, 48])
// Free play reuses one save slot. Story positions and journal entries are
// untouched no matter how many remixes a player chooses to play.
export const freeSlot = levels.length
type Play = { board: Placement[]; history: Placement[][] }
export type Progress = {
  current: number
  freeRound: number
  sound: boolean
  music: number
  effects: number
  still: boolean
  guide: boolean | null
  games: Record<number, Play>
  solved: number[]
  // Indexes of the sentences found each day, in discovery order.
  readings?: number[][]
}

export function puzzleAt(state: Progress, id = state.current): Level {
  // On a replay, break hint ties toward the undiscovered line. The
  // alternative still respects every matching placement already made.
  const found = state.readings?.[id]
  if (daily && found?.length === 1 && found[0] === 0 && week[id]?.reverse) return week[id].reverse
  return id === freeSlot ? freePlay(state.freeRound) : levels[id]
}

function validBoard(level: Level, board: Placement[]) {
  return (
    level &&
    Array.isArray(board) &&
    board.length === level.words.length &&
    board.every(Boolean) &&
    intact(level, board) &&
    board.every((p, i) => canPlace(level, board, i, p))
  )
}

export function loadProgress(): Progress {
  const initial: Progress = {
    current: daily ? dayIndex(new URLSearchParams(window.location.search).get('daily')) : 0,
    freeRound: 0,
    sound: true,
    ...defaults,
    still: false,
    guide: null,
    games: {},
    solved: [],
  }
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as (Progress & { edition?: string }) | null
    if (!data || !Number.isInteger(data.current) || data.current < 0 || data.current > freeSlot) return initial
    if (!Number.isSafeInteger(data.freeRound) || data.freeRound < 0) data.freeRound = 0
    const games: Progress['games'] = {}
    if (daily) {
      data.readings = week.map((day, id) => {
        const lines = data.readings?.[id]
        if (!Array.isArray(lines)) return []
        return [...new Set(lines.filter(n => n === 0 || (n === 1 && day.reverse)))]
      })
    }
    for (const [key, value] of Object.entries(data.games)) {
      const id = Number(key)
      // Preserve journal entries, preferences and compatible unfinished boards.
      if (data.edition === 'letters' || data.edition === 'paper-boats') {
        const number = id === freeSlot ? levels.findIndex(l => l.title === puzzleAt(data, id).title) + 1 : id + 1
        if (newLayouts.has(number) || (data.edition === 'letters' && revisedBoards.has(number))) continue
      } else if (data.edition !== edition && id >= 2) continue
      const level = puzzleAt(data, id)
      if (!level || !Array.isArray(value?.history)) continue
      const history = value.history.filter(board => validBoard(level, board))
      const board = validBoard(level, value.board) ? value.board : history.pop()
      if (board) games[id] = { board, history }
    }
    return {
      current: daily ? initial.current : data.current,
      readings: daily ? data.readings : undefined,
      freeRound: data.freeRound,
      sound: data.sound !== false,
      music: Number.isFinite(data.music) ? Math.max(0, Math.min(100, data.music)) : defaults.music,
      effects: Number.isFinite(data.effects) ? Math.max(0, Math.min(100, data.effects)) : defaults.effects,
      still: data.still === true,
      guide: typeof data.guide === 'boolean' ? data.guide : null,
      games,
      solved: [...new Set(data.solved.filter(id => Number.isInteger(id) && levels[id]))],
    }
  } catch {
    return initial
  }
}

export function saveProgress(state: Progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...state, edition }))
  } catch {
    // Private browsing and storage limits should never interrupt a puzzle.
  }
}

// The reveal and the solved board must advance to exactly the same place.
export function nextPuzzle({ current, solved }: Progress) {
  const missing = levels.findIndex((_, i) => !solved.includes(i))
  const last = current === levels.length - 1
  const finished = current !== freeSlot && missing === -1 && (last || current === solved.at(-1))
  const next = current === freeSlot || finished ? freeSlot : last ? missing : current + 1
  return { finished, next }
}

export function currentPlay(state: Progress): Play {
  return state.games[state.current] ?? { board: puzzleAt(state).start, history: [] }
}

type Action =
  | { type: 'mix'; channel: 'music' | 'effects'; volume: number }
  | { type: 'guide'; enabled: boolean }
  | { type: 'open'; id: number }
  | { type: 'move'; board: Placement[] }
  | { type: 'undo' | 'sound' | 'still' | 'replay' | 'another' }

export function progressReducer(state: Progress, action: Action): Progress {
  const id = state.current
  const { board, history } = currentPlay(state)
  const games = { ...state.games }
  switch (action.type) {
    case 'guide':
      return { ...state, guide: action.enabled }
    case 'still':
      return { ...state, still: !state.still }
    case 'mix':
      return { ...state, [action.channel]: action.volume }
    case 'sound':
      if (!state.music && !state.effects) return { ...state, sound: true, ...defaults }
      return { ...state, sound: !state.sound }
    case 'open':
      return { ...state, current: action.id }
    case 'move': {
      games[id] = { board: action.board, history: [...history.slice(-59), board] }
      const cleared = id !== freeSlot && analyze(levels[id], action.board).won
      const solved = cleared && !state.solved.includes(id) ? [...state.solved, id] : state.solved
      if (daily && cleared) {
        const readings = state.readings?.slice() ?? []
        const line = reading(id, action.board) === week[id].level ? 0 : 1
        readings[id] = [...new Set([...(readings[id] ?? []), line])]
        return { ...state, games, solved, readings }
      }
      return { ...state, games, solved }
    }
    case 'another':
      delete games[freeSlot]
      return { ...state, current: freeSlot, freeRound: state.freeRound + 1, games }
    case 'replay':
      delete games[id]
      return { ...state, games }
    case 'undo':
      if (!history.length) return state
      games[id] = { board: history[history.length - 1], history: history.slice(0, -1) }
      return { ...state, games }
  }
}
