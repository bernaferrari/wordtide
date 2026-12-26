import { choices, modes, readDraft, type Draft } from './composer.ts'

// Links carry a snapshot, never a device-local ID or the player's moves.
// Positions use 0–80 for across and 81–161 for down. Word indices are
// relative to the message, keeping the link short even for long words.
const prefix = '#play=1.'
export function puzzleHash(draft: Draft) {
  const tokens = choices(draft.line)
  const pieces = draft.solution.map(
    ({ x, y, vertical }, i) => tokens.indexOf(draft.words[i]) * 162 + Number(vertical) * 81 + y * 9 + x,
  )
  const json = JSON.stringify([draft.title, draft.line, modes.indexOf(draft.mode), pieces])
  const binary = String.fromCharCode(...new TextEncoder().encode(json))
  return prefix + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function parsePuzzleHash(hash: string) {
  if (!hash.startsWith(prefix) || hash.length > 1600) return
  const encoded = hash.slice(prefix.length)
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) return
  try {
    const bytes = Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
    const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!Array.isArray(data) || data.length !== 4) return
    const [title, line, mode, pieces] = data
    if (
      typeof line !== 'string' ||
      line.length > 110 ||
      !Number.isInteger(mode) ||
      !Array.isArray(pieces) ||
      pieces.length > 6
    )
      return
    const tokens = choices(line)
    if (!pieces.every(p => Number.isInteger(p) && p >= 0 && p < tokens.length * 162)) return
    const words = pieces.map(p => tokens[Math.floor(p / 162)])
    const solution = pieces.map(p => ({ x: p % 9, y: Math.floor((p % 81) / 9), vertical: p % 162 >= 81 }))
    return readDraft({ title, line, mode: modes[mode], words, solution })
  } catch {
    return
  }
}
