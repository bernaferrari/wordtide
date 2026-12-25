import { levels } from './levels.ts'
import { analyze, canPlace } from './rules.ts'
import type { Placement } from './types.ts'

const storageKey = 'wordtide.progress.1'
const edition = 'letters'
type Play = { board: Placement[]; history: Placement[][] }
export type Progress = {
  current: number
  sound: boolean
  still: boolean
  guide: boolean | null
  games: Record<number, Play>
  solved: number[]
}

function validBoard(id: number, board: Placement[]) {
  const level = levels[id]
  return level && Array.isArray(board) && board.length === level.words.length &&
    board.every(Boolean) && board.every((p, i) => canPlace(level, board, i, p))
}

export function loadProgress(): Progress {
  const initial: Progress = { current: 0, sound: true, still: false, guide: null, games: {}, solved: [] }
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as (Progress & { edition?: string }) | null
    if (!data || !Number.isInteger(data.current) || !levels[data.current]) return initial
    const games: Progress['games'] = {}
    for (const [key, value] of Object.entries(data.games)) {
      const id = Number(key)
      // The original campaign shared only its first two boards with this edition.
      // Keep completion marks and preferences, and discard incompatible moves.
      if (data.edition !== edition && id >= 2) continue
      if (!levels[id] || !Array.isArray(value?.history)) continue
      const history = value.history.filter(board => validBoard(id, board))
      const board = validBoard(id, value.board) ? value.board : history.pop()
      if (board) games[id] = { board, history }
    }
    return {
      current: data.current,
      sound: data.sound !== false,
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

export function currentPlay(state: Progress): Play {
  return state.games[state.current] ?? { board: levels[state.current].start, history: [] }
}

type Action = { type: 'guide'; enabled: boolean } | { type: 'open'; id: number } | { type: 'move'; board: Placement[] }
  | { type: 'undo' | 'sound' | 'still' | 'replay' }

export function progressReducer(state: Progress, action: Action): Progress {
  const id = state.current
  const { board, history } = currentPlay(state)
  const games = { ...state.games }
  switch (action.type) {
    case 'guide':
      return { ...state, guide: action.enabled }
    case 'still':
      return { ...state, still: !state.still }
    case 'sound':
      return { ...state, sound: !state.sound }
    case 'open':
      return { ...state, current: action.id }
    case 'move': {
      games[id] = { board: action.board, history: [...history.slice(-59), board] }
      const cleared = analyze(levels[id], action.board).won
      const solved = cleared && !state.solved.includes(id) ? [...state.solved, id] : state.solved
      return { ...state, games, solved }
    }
    case 'replay':
      delete games[id]
      return { ...state, games }
    case 'undo':
      if (!history.length) return state
      games[id] = { board: history[history.length - 1], history: history.slice(0, -1) }
      return { ...state, games }
  }
}
