import { unsent } from './unsent.ts'
import { cardSize, cardsPerSea, seas } from '../voyage/route.ts'
import { voyage, pack, topic, inPortuguese, setting, targetMoves } from '../voyage/index.ts'
import { book } from '../books/index.ts'
import { dayIndex } from './daily.ts'
import { otherLine } from './otherLine.ts'
import { intact } from './pieces.ts'
import { freePlay } from './freeplay.ts'
import { alternate, cut, daily, levels, story, reading, otherReadings } from './levels.ts'
import { analyze, canPlace, samePlacement } from './rules.ts'
import type { Level, Placement } from './types.ts'

// Keep the original key so returning players retain their games and preferences.
const storageKey = voyage
  ? 'wordtide.voyage.1'
  : book
    ? 'wordtide.book.' + book.id + '.1'
    : daily
      ? 'wordtide.blue-trail.1'
      : cut
        ? 'wordtide.cut.1'
        : alternate
          ? 'letterdrift.variations.1'
          : 'wordtide.progress.1'
const defaults = { music: 50, effects: 70 }
// Each translation revision lists the puzzle numbers whose positions changed.
// Prior completions and the journal are independent of the saved coordinates.
const bookRevisions: Record<string, number[][]> = {
  genesis: [
    [9, 16, 18, 21, 25, 27, 31, 35, 38, 39, 48],
    [
      1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 15, 17, 19, 20, 22, 23, 24, 26, 28, 29, 30, 33, 34, 36, 37, 41, 43, 44, 45,
      46, 47,
    ],
    [1, 2, 3, 9, 13, 14, 15, 20, 21, 23, 28, 29, 31, 34, 35, 36, 42, 43, 44],
    [8, 9, 17, 19, 22, 24, 25, 27, 28, 29, 31, 33, 38, 42, 45, 46],
  ],
  'genesis-pt': [
    [16, 18, 21, 28, 33, 34, 39, 43],
    [15, 16, 18, 26, 28, 30, 33, 38, 39, 43],
    [
      2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 17, 19, 20, 21, 22, 23, 24, 27, 29, 30, 31, 32, 34, 35, 36, 37, 41, 42, 44,
      45, 46, 47, 48,
    ],
    [2, 3, 9, 10, 15, 20, 21, 23, 28, 29, 35, 36, 42, 43, 44],
    [8, 9, 14, 19, 22, 23, 24, 25, 26, 27, 33, 34, 35, 38, 39, 40, 41, 46, 48],
  ],
}
const revisions = book ? (bookRevisions[book.id] ?? []) : []
const bookEdition = (revision: number) => book!.id + '.' + levels.length + (revision ? '.' + (revision + 1) : '')
const edition = voyage
  ? 'voyage.1'
  : book
    ? bookEdition(revisions.length)
    : daily || cut
      ? 'crossings'
      : alternate
        ? 'higher'
        : 'crosswinds'
const crosswinds = new Set([13, 15, 16, 17, 19, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33, 34, 38, 40, 43, 44])
const linkedScenes = new Set([6, 13, 14, 20, 21, 28, 35, 36])
// Earlier coordinates on revised outlines could fit physically but change
// which letter the player picked up. Keep their journal and all other games.
const changedScenes = new Set(alternate ? [4] : [4, 6, 8, 27, 29])
const newOutlines = new Set([7, 14, 22, 32, 39, 41, 46])
const redesigned = new Set([10, 13, 14, 18, 20, 24, 26, 28, 29, 35, 37, 39, 40, 41, 45, 46, 47, 48])
const newLayouts = new Set([11, 22, 25, 29, 36, 39, 43, 44])
const revisedBoards = new Set([5, 16, 20, 31, 33, 46, 48])
// Free play reuses one save slot. Story positions and journal entries are
// untouched no matter how many remixes a player chooses to play.
export const freeSlot = levels.length
type Play = { board: Placement[]; history: Placement[][]; other?: boolean }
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
  letters?: Record<number, Play & { read: boolean }>
  stamps?: number[]
  openedMail?: number[]
  onTarget?: number[]
  // Indexes of the sentences found on each puzzle, in discovery order.
  readings?: number[][]
}

export type SavedProgress = Progress & { edition?: string }

export function puzzleAt(state: Progress, id = state.current): Level {
  // On a replay, break hint ties toward the undiscovered line. The
  // alternative still respects every matching placement already made.
  const found = state.readings?.[id]
  const second = otherReadings[id]
  if (second && found?.length && state.games[id]?.other)
    return found[0] === 0 ? otherLine(second, levels[id]) : otherLine(levels[id], second)
  if (found?.length === 1 && found[0] === 0 && second) return second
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

function loadGame(): Progress {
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
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as SavedProgress | null
    if (!data || !Number.isInteger(data.current) || data.current < 0 || data.current > freeSlot) return initial
    if (voyage) {
      if (data.current === freeSlot) return initial
      // Map progress belongs to the journey. Loose pieces belong to
      // a specific vocabulary and must never migrate to a different fill.
      data.games = JSON.parse(localStorage.getItem(storageKey + '.' + pack) ?? '{}')
    }
    // The original single-chapter books saved their remix in slot 8.
    // Apply later board revisions too, then resume at the new chapter if the book grew.
    if (book && data.edition === book.id) {
      if (levels.length > 8) delete data.games[8]
      data.edition = bookEdition(0)
    }
    if (!Number.isSafeInteger(data.freeRound) || data.freeRound < 0) data.freeRound = 0
    const previous = revisions.findIndex((_, i) => data.edition === bookEdition(i))
    if (previous >= 0) {
      const reworded = revisions.slice(previous).flat()
      for (const number of reworded) delete data.games[number - 1]
      // Changes to piece counts can change the remix order.
      delete data.games[freeSlot]
      data.edition = edition
    }
    const letters: Progress['letters'] = {}
    if (levels === story && data.letters)
      for (const [key, game] of Object.entries(data.letters)) {
        const chapter = Number(key)
        const level = unsent[chapter]
        if (level && validBoard(level, game?.board) && Array.isArray(game.history)) {
          letters[chapter] = {
            board: game.board,
            history: game.history.filter(b => validBoard(level, b)).slice(-60),
            read: game.read === true,
          }
        }
      }
    const games: Progress['games'] = {}
    const readings: number[][] = []
    for (const [id, other] of otherReadings.entries()) {
      if ((!daily && !other) || !data.solved.includes(id)) continue
      const saved = data.readings?.[id]
      const lines = Array.isArray(saved) ? saved.filter(n => n === 0 || (n === 1 && other)) : []
      // Older story saves always showed the original line.
      readings[id] = lines.length ? [...new Set(lines)] : [0]
    }
    data.readings = readings.length ? readings : undefined
    for (const [key, value] of Object.entries(data.games)) {
      const id = Number(key)
      if (voyage && !levels[id]) continue
      if (levels === story && data.edition !== edition && (id === freeSlot || crosswinds.has(id + 1))) continue
      // Preserve journal entries, preferences and compatible unfinished boards.
      if (
        levels === story &&
        data.edition !== edition &&
        data.edition !== 'handoffs' &&
        (id === freeSlot || linkedScenes.has(id + 1))
      )
        continue
      if (
        (alternate || levels === story) &&
        data.edition !== edition &&
        data.edition !== 'handoffs' &&
        data.edition !== 'higher' &&
        (id === freeSlot || changedScenes.has(id + 1))
      )
        continue
      if (
        !daily &&
        data.edition !== edition &&
        data.edition !== 'handoffs' &&
        data.edition !== 'higher' &&
        data.edition !== 'crossings'
      ) {
        // The free play order has changed. Director’s cut IDs refer to a
        // shorter list, so compare the source scene rather than its index.
        if (id === freeSlot) continue
        const scene = story.findIndex(l => l.title === levels[id]?.title) + 1
        // The variations keep the earlier connected arrangements except Long Silence.
        if (newOutlines.has(scene) && (!alternate || scene === 7)) continue
        if (data.edition !== 'two-letters' && redesigned.has(scene)) continue
      }
      if (data.edition === 'letters' || data.edition === 'paper-boats') {
        const number = id === freeSlot ? levels.findIndex(l => l.title === puzzleAt(data, id).title) + 1 : id + 1
        if (newLayouts.has(number) || (data.edition === 'letters' && revisedBoards.has(number))) continue
      } else if (
        data.edition !== edition &&
        data.edition !== 'handoffs' &&
        data.edition !== 'crossings' &&
        data.edition !== 'higher' &&
        data.edition !== 'two-letters' &&
        data.edition !== 'last-bite' &&
        id >= 2
      )
        continue
      const level = puzzleAt(data, id)
      if (!level || !Array.isArray(value?.history)) continue
      const history = value.history.filter(board => validBoard(level, board))
      const board = validBoard(level, value.board) ? value.board : history.pop()
      // An untouched board has nothing to lose. Deal it again, because older
      // openings could leave a word sitting in another word's place.
      if (board && !history.length && !value.other && !analyze(level, board).won) continue
      if (board && !(voyage && id !== data.current && analyze(level, board).won))
        games[id] = {
          board,
          history: history.slice(-60),
          ...(value.other === true && otherReadings[id] && { other: true }),
        }
    }
    return {
      current: daily ? initial.current : data.current,
      letters: Object.keys(letters).length ? letters : undefined,
      onTarget:
        voyage && Array.isArray(data.onTarget)
          ? [...new Set(data.onTarget.filter(i => data.solved.includes(i)))]
          : undefined,
      stamps:
        voyage && Array.isArray(data.stamps)
          ? [...new Set(data.stamps.filter(i => Number.isInteger(i) && i >= 0 && i < levels.length / cardSize))]
          : undefined,
      openedMail:
        voyage && Array.isArray(data.openedMail)
          ? [...new Set(data.openedMail.filter(i => Number.isInteger(i) && i >= 0 && i < seas))]
          : undefined,
      readings: data.readings,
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

// Opening the daily or changing language should never turn music or motion back on.
const sharedSettings = !cut && !alternate
const settingsKey = 'wordtide.settings.1'
export function loadProgress(): Progress {
  const state = loadGame()
  if (!sharedSettings) return state
  try {
    const settings = JSON.parse(localStorage.getItem(settingsKey) ?? 'null') as Partial<Progress> | null
    if (settings) {
      for (const key of ['music', 'effects'] as const) {
        const value = settings[key]
        if (typeof value === 'number' && value >= 0 && value <= 100) state[key] = value
      }
      for (const key of ['sound', 'still', 'guide'] as const) {
        const value = settings[key]
        if (typeof value === 'boolean') state[key] = value
      }
    }
  } catch {
    /* Fall back to the settings stored with this collection. */
  }
  return state
}

export function saveProgress(state: Progress) {
  try {
    if (voyage) {
      localStorage.setItem(storageKey + '.' + pack, JSON.stringify(state.games))
      localStorage.setItem('wordtide.voyage.preferences', setting(topic, inPortuguese))
      localStorage.setItem(storageKey, JSON.stringify({ ...state, games: {}, edition }))
    } else localStorage.setItem(storageKey, JSON.stringify({ ...state, edition }))
    if (sharedSettings) {
      const { sound, music, effects, still, guide } = state
      localStorage.setItem(settingsKey, JSON.stringify({ sound, music, effects, still, guide }))
    }
  } catch {
    // Private browsing and storage limits should never interrupt a puzzle.
  }
}

// The reveal and the solved board must advance to exactly the same place.
export function nextPuzzle({ current, solved }: Progress) {
  const missing = levels.findIndex((_, i) => !solved.includes(i))
  if (voyage) {
    const ahead = levels.findIndex((_, i) => i > current && !solved.includes(i))
    return { finished: missing === -1, next: ahead >= 0 ? ahead : Math.max(0, missing) }
  }
  const last = current === levels.length - 1
  const finished = current !== freeSlot && missing === -1 && (last || current === solved.at(-1))
  const next = current === freeSlot || finished ? freeSlot : last ? missing : current + 1
  return { finished, next }
}

export function currentPlay(state: Progress): Play {
  return state.games[state.current] ?? { board: puzzleAt(state).start, history: [] }
}

// Reset starts a fresh attempt, but Undo can still recover the previous one.
export function movesMade(id: number, play?: Play) {
  if (!play) return 0
  const start = levels[id].start
  const opening = (board: Placement[]) => board.every((p, i) => samePlacement(p, start[i]))
  if (opening(play.board)) return 0
  return play.history.length - Math.max(0, play.history.findLastIndex(opening))
}

type Action =
  | { type: 'mix'; channel: 'music' | 'effects'; volume: number }
  | { type: 'guide'; enabled: boolean }
  | { type: 'letter'; chapter: number; play: Play }
  | { type: 'stamp'; card: number }
  | { type: 'unseal'; sea: number }
  | { type: 'open'; id: number }
  | { type: 'move'; board: Placement[] }
  | { type: 'undo'; steps?: number }
  | { type: 'sound' | 'still' | 'other' | 'replay' | 'another' }

export function progressReducer(state: Progress, action: Action): Progress {
  const id = state.current
  const { board, history } = currentPlay(state)
  const games = { ...state.games }
  switch (action.type) {
    case 'letter': {
      const { chapter, play } = action
      const read = state.letters?.[chapter]?.read || analyze(unsent[chapter], play.board).won
      return { ...state, letters: { ...state.letters, [chapter]: { ...play, read } } }
    }
    case 'stamp':
      return { ...state, stamps: [...new Set([...(state.stamps ?? []), action.card])] }
    case 'unseal':
      if (state.stamps?.filter(n => Math.floor(n / cardsPerSea) === action.sea).length !== cardsPerSea) return state
      return { ...state, openedMail: [...new Set([...(state.openedMail ?? []), action.sea])] }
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
      // Archive the result as a check and a star. Don't keep hundreds
      // of solved boards and undo stacks in memory or browser storage.
      if (voyage && action.id !== id && games[id] && analyze(levels[id], board).won) {
        delete games[id]
        return { ...state, games, current: action.id }
      }
      return { ...state, current: action.id }
    case 'move': {
      games[id] = { ...games[id], board: action.board, history: [...history.slice(-59), board] }
      const cleared = id !== freeSlot && analyze(levels[id], action.board).won
      const solved = cleared && !state.solved.includes(id) ? [...state.solved, id] : state.solved
      if (cleared && voyage && movesMade(id, games[id]) <= targetMoves(id))
        return { ...state, games, solved, onTarget: [...new Set([...(state.onTarget ?? []), id])] }
      if (cleared && (daily || otherReadings[id])) {
        const readings = state.readings?.slice() ?? []
        const line = reading(id, action.board) === levels[id] ? 0 : 1
        readings[id] = [...new Set([...(readings[id] ?? []), line])]
        return { ...state, games, solved, readings }
      }
      return { ...state, games, solved }
    }
    case 'another':
      delete games[freeSlot]
      return { ...state, current: freeSlot, freeRound: state.freeRound + 1, games }
    case 'other': {
      if (!otherReadings[id] || state.readings?.[id]?.length !== 1) return state
      games[id] = { board, history: [], other: true }
      const attempt = { ...state, games }
      games[id].board = puzzleAt(attempt).start
      return attempt
    }
    case 'replay':
      delete games[id]
      return { ...state, games }
    case 'undo':
      if (!history.length) return state
      games[id] = {
        ...games[id],
        board: history[history.length - (action.steps ?? 1)],
        history: history.slice(0, -(action.steps ?? 1)),
      }
      return { ...state, games }
  }
}
