import { validEcho } from './echo.ts'
import type { Placement } from '../game/types.ts'
import { analyze, canPlace } from '../game/rules.ts'
import { intact } from '../game/pieces.ts'
import type { Puzzle } from './compile.ts'

export type Game = { board: Placement[]; history: Placement[][]; read?: string; skies?: Placement[][] }
export type Save = { index: number; games: Game[] }
export function load(key: string, puzzles: Puzzle[]): Save {
  const fresh: Save = { index: 0, games: puzzles.map(p => ({ board: p.level.start, history: [] })) }
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Save | null
    if (!saved || !Array.isArray(saved.games)) return fresh
    if (Number.isInteger(saved.index) && puzzles[saved.index]) fresh.index = saved.index
    puzzles.forEach((p, i) => {
      const game = saved.games[i]
      const valid = (b: Placement[]) => {
        if (!Array.isArray(b) || b.length !== p.level.words.length || b.some(q => !q)) return false
        if (p.echo) return validEcho(p.echo, b)
        const level = p.level
        return intact(level, b) && b.every((q, j) => canPlace(level, b, j, q))
      }
      if (!game) return
      const read =
        game.read === p.level.line || game.read === p.alternate || game.read === p.back ? game.read : undefined
      // A former floating anchor may no longer form a valid pair. Keep its
      // collected line and restart just that deal if it can't be resumed.
      if (!valid(game.board)) {
        fresh.games[i].read = read
        return
      }
      const history = Array.isArray(game.history) ? game.history.slice(-60).filter(valid) : []
      const skies =
        p.level.stars && Array.isArray(game.skies)
          ? game.skies.filter(b => valid(b) && analyze(p.level, b).won)
          : undefined
      fresh.games[i] = { board: game.board, history, read, skies }
    })
  } catch {
    /* Private browsing or an older save. */
  }
  return fresh
}
export function remember(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* The in-memory chapter still works. */
  }
}
export const themes = ['prism', 'ink', 'coast', 'hills'] as const
export type Theme = (typeof themes)[number]
export function preferences(): { muted: boolean; still: boolean; theme: Theme } {
  try {
    const prefs = JSON.parse(localStorage.getItem('wordtide.shores.options') ?? '{}')
    const original = JSON.parse(localStorage.getItem('wordtide.settings.1') ?? '{}')
    return {
      muted: !!(prefs.muted ?? original.sound === false),
      still: !!(prefs.still ?? original.still),
      theme: themes.find(theme => theme === prefs.theme) ?? themes[0],
    }
  } catch {
    return { muted: false, still: false, theme: themes[0] }
  }
}
