import { Glow } from './Light'
import { useEffect, useState, useContext, useSyncExternalStore } from 'react'
import { remember } from '../shores/save'
import { playSound } from '../audio'

export function read<T>(key: string, empty: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? empty
  } catch {
    return empty
  }
}
const marks = 'wordtide.gallery.album.1'
let progress = new Set(read<string[]>(marks, [])?.filter?.(x => typeof x === 'string') ?? [])
export const album = () => progress
const listeners = new Set<() => void>()
function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export function useAlbum() {
  return useSyncExternalStore(subscribe, album)
}
export function collect(id: string) {
  if (progress.has(id)) return
  progress = new Set([...progress, ...(read<string[]>(marks, [])?.filter?.(x => typeof x === 'string') ?? []), id])
  remember(marks, [...progress])
  listeners.forEach(cb => cb())
}
export function usePages<T>(name: string, initial: T, valid: (state: T) => boolean, complete: (state: T) => boolean) {
  const glow = useContext(Glow)
  const key = 'wordtide.gallery.' + name
  const [pages, update] = useState<T[]>(() => {
    try {
      const list = read<T[]>(key, [])
      if (list.length && list.every(valid)) return list.slice(-61)
    } catch {
      /* An older format restarts just this board. */
    }
    return [initial]
  })
  const [ripple, pulse] = useState<{ id: number; points: number[] }>()
  const [back, preview] = useState(0)
  const now = pages.at(-1)!
  const won = complete(now)
  useEffect(() => {
    remember(key, pages)
    if (won) collect(name)
  }, [key, pages, won, name])
  function move(next: T, cue: 'match' | 'rotate' | 'drop' = 'match', points: number[] = []) {
    if (back || !valid(next)) return
    update([...pages.slice(-60), next])
    const finished = complete(next)
    if (cue === 'match' || finished) {
      const tile = document.querySelector(points.length ? '[data-cell-id="' + points[0] + '"]' : '.gather-group .mark')
      const rect = tile?.getBoundingClientRect()
      glow(finished, rect)
      pulse({ id: performance.now(), points })
    } else pulse(undefined)
    playSound(finished ? 'win' : cue)
  }
  function seek(n: number) {
    pulse(undefined)
    update(pages.slice(0, -n))
    preview(0)
    playSound('undo')
  }
  function reset() {
    pulse(undefined)
    update([initial])
    preview(0)
    playSound('reset')
  }
  return {
    ripple,
    current: pages.at(-1 - back) ?? now,
    move,
    won,
    reset,
    rewind: { count: pages.length - 1, onSeek: seek, onUndo: () => seek(1), preview },
  }
}
export function unlocked() {
  const solved = read<{ solved: number[] }>('wordtide.progress.1', { solved: [] }).solved
  const opened = Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 8 }, (_, j) => i * 8 + j).every(id => solved?.includes?.(id)),
  )
  const two = ['en', 'pt-BR'].some(lang => {
    const games = read<{ games: { read?: string }[] }>('wordtide.shores.brothers.' + lang + '.1', { games: [] }).games
    return Array.isArray(games) && games.length === 8 && games.every(g => g?.read)
  })
  return [two, ...opened]
}
