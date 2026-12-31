import { Delete } from 'lucide-react'
import { type CSSProperties, type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { initAudio, playSound } from '../audio'
import { COLUMNS, ROWS } from './engine'
import { Bar, Frame } from './Frame'
import { Scene } from './Scene'
import { type Size, useSize } from './useSize'
import {
  blank,
  crossings,
  finished,
  held,
  help,
  known,
  type Letters,
  put,
  right,
  rub,
  sceneOf,
  settled,
  written,
} from './ink'

const keys = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

/** Leave room for the clue above, and for the keys or the list of clues below. */
function plan({ width, height }: Size, touch: boolean) {
  const beside = width > height * 1.2 && height < 640
  const head = beside ? 58 : Math.max(126, height * 0.155)
  const tray = beside ? 16 : touch ? Math.max(162, Math.min(250, height * 0.205)) : Math.max(140, height * 0.17)
  const room = beside ? width * 0.56 : width
  const cell = Math.floor(Math.min((room - 30) / COLUMNS, (height - head - tray) / ROWS, 78))
  const spare = height - head - tray - cell * ROWS
  return {
    beside,
    head,
    tray,
    cell,
    top: Math.round(head + spare * 0.5),
    left: Math.round((room - cell * COLUMNS) / 2),
  }
}

type Props = {
  index: number
  letters: Letters
  /** Clues that have been read once stay read. */
  read: readonly number[]
  muted: boolean
  onLetters: (letters: string[], read: number[], done: boolean) => void
  onMute: () => void
  onWall: () => void
  onNext: () => void
}

export function Write({ index, letters, read, muted, onLetters, onMute, onWall, onNext }: Props) {
  const card = written[index]
  const stage = useRef<HTMLDivElement>(null)
  const size = useSize(stage)
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const { board, seats, world } = useMemo(() => sceneOf(card, letters), [card, letters])
  const [cursor, setCursor] = useState(() => {
    const slot = Math.max(
      0,
      card.slots.findIndex((_, i) => !right(card, letters, i) && known(card, world, letters, i)),
    )
    return { slot, index: Math.max(0, letters[slot].indexOf(' ')) }
  })
  const timer = useRef(0)
  /** The clue the page is about to turn to. */
  const ahead = useRef<number>(undefined)
  const done = finished(card, letters)
  const at = plan(size, touch)
  const { cell, left, top, beside } = at
  const view = [(-left / cell) * 100, (-top / cell) * 100, (size.width / cell) * 100, (size.height / cell) * 100]
    .map(n => n.toFixed(1))
    .join(' ')

  const clear = known(card, world, letters, cursor.slot) || read.includes(cursor.slot)
  const clue = card.clues[cursor.slot]
  const full = !letters[cursor.slot].includes(' ')
  const taken = right(card, letters, cursor.slot)

  const choose = useCallback(
    (slot: number, now: Letters = letters) => {
      window.clearTimeout(timer.current)
      ahead.current = undefined
      const gap = now[slot].indexOf(' ')
      setCursor({ slot, index: Math.max(0, gap) })
    },
    [letters],
  )
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const change = useCallback(
    (next: string[], place: number, slot = cursor.slot) => {
      const after = sceneOf(card, next)
      const readable = card.slots.map((_, i) => i).filter(i => known(card, after.world, next, i))
      const fresh = readable.filter(i => card.clues[i].needs && !read.includes(i))
      const complete = finished(card, next)
      const took = right(card, next, slot) && next[slot] !== letters[slot]
      onLetters(next, [...read, ...fresh], complete)
      setCursor({ slot, index: place })
      window.clearTimeout(timer.current)
      ahead.current = undefined
      if (complete) playSound('win')
      else if (took) {
        playSound('match')
        // Let the world finish moving, then turn to whatever it uncovered.
        const waiting = (i: number) => after.world.places[i].open && !right(card, next, i)
        const opened = after.world.places.findIndex((spot, i) => spot.open && !world.places[i].open && waiting(i))
        const to = [...fresh, opened, ...readable, ...read].find(i => i >= 0 && waiting(i))
        if (to === undefined) return
        ahead.current = to
        timer.current = window.setTimeout(() => choose(to, next), fresh.length ? 2600 : 1500)
      } else playSound('tap')
    },
    [card, choose, cursor, letters, onLetters, read, world],
  )

  const type = useCallback(
    (letter: string) => {
      // Anyone already typing the next answer need not wait for the page to turn.
      const early = ahead.current !== undefined && settled(card, letters, cursor.slot)
      const slot = early ? ahead.current! : cursor.slot
      if (done || settled(card, letters, slot)) return
      const length = card.slots[slot].size
      const fixed = (i: number) => held(card, world, letters, slot, i)
      let i = early || cursor.index >= length ? 0 : cursor.index
      while (i < length && fixed(i)) i++
      if (i >= length) return
      let next = i + 1
      while (next < length && fixed(next)) next++
      change(put(card, letters, slot, i, letter), next, slot)
    },
    [card, change, cursor, done, letters, world],
  )

  const erase = useCallback(() => {
    const { slot } = cursor
    if (done) return
    // A finished word lifts out whole, and takes its weather with it.
    if (settled(card, letters, slot)) {
      const next = rub(card, letters, slot)
      change(next, Math.max(0, next[slot].indexOf(' ')))
      playSound('undo')
      return
    }
    const loose = (i: number) => letters[slot][i] !== ' ' && !held(card, world, letters, slot, i)
    let i = Math.min(cursor.index, card.slots[slot].size - 1)
    if (cursor.index >= card.slots[slot].size || !loose(i)) {
      if (cursor.index < card.slots[slot].size) i--
      while (i >= 0 && !loose(i)) i--
    }
    if (i >= 0) change(put(card, letters, slot, i, ' '), i)
  }, [card, change, cursor, done, letters, world])

  const step = useCallback(
    (by: number) => {
      const count = card.slots.length
      for (let n = 1; n <= count; n++) {
        const slot = (cursor.slot + by * n + count * n) % count
        if (world.places[slot].open && (n === count || !settled(card, letters, slot))) return choose(slot)
      }
    },
    [card, choose, cursor.slot, letters, world],
  )

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || done) return
      const button = e.target instanceof HTMLButtonElement
      if (/^[a-z]$/i.test(e.key)) type(e.key.toUpperCase())
      else if (e.key === 'Backspace') erase()
      else if (e.key === 'Enter' && !button) step(1)
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1)
      else return
      e.preventDefault()
      initAudio()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [done, erase, step, type])

  function touchSlot(e: MouseEvent<HTMLButtonElement>, slot: number) {
    initAudio()
    playSound('pick')
    const place = world.places[slot]
    const box = e.currentTarget.getBoundingClientRect()
    const along = place.down ? (e.clientY - box.top) / box.height : (e.clientX - box.left) / box.width
    const spot = Math.max(0, Math.min(place.size - 1, Math.floor(along * place.size)))
    const cross = crossings(world, slot, spot)[0]
    if (slot !== cursor.slot || !e.detail) {
      // Where a finished word lies over an unfinished one, the tap is meant for the second.
      const under = cross && cross.slot !== cursor.slot && settled(card, letters, slot)
      return choose(e.detail && under && !settled(card, letters, cross.slot) ? cross.slot : slot)
    }
    // A second tap where two words cross turns to the other one.
    if (cross) choose(cross.slot)
    else setCursor({ slot, index: spot })
  }
  /** Where words cross, one of them does the lettering: the finished one, or the one on top. */
  function lent(slot: number, k: number) {
    if (!settled(card, letters, slot)) return held(card, world, letters, slot, k)
    return crossings(world, slot, k).some(cross => cross.slot > slot && settled(card, letters, cross.slot))
  }
  function hint() {
    initAudio()
    const given = help(card, letters, cursor.slot)
    if (!given) return step(1)
    change(given.letters, given.index + 1)
    playSound('hint')
  }

  return (
    <div
      ref={stage}
      className={`st-stage st-writing st-${card.family} st-${world.hour}${done ? ' st-done' : ''}${beside ? ' st-beside' : ''}`}
      style={{ '--cell': cell + 'px', '--tray': at.tray + 'px', '--head': at.head + 'px' } as CSSProperties}>
      <Scene card={board} world={world} seats={seats} view={view} />
      <div className="st-grain" />
      <Bar title={card.title} muted={muted} done={done} onWall={onWall} onMute={onMute} onHelp={hint} />

      <div className="st-clue" aria-live="polite">
        <p key={cursor.slot + String(clear)} className={clear ? undefined : 'st-away'}>
          {clear ? clue.text : clue.away}
        </p>
        <small>{full && !taken ? 'Nothing stirs.' : ''}</small>
      </div>

      {card.clues.map((note, i) => {
        if (!note.spot || !note.needs) return null
        const shown = known(card, world, letters, i) && !right(card, letters, i) && i !== cursor.slot
        return (
          <button
            key={i}
            className={'st-note st-by-' + (/^[a-z]/.test(note.needs) ? note.needs : 'sand') + (shown ? ' st-here' : '')}
            style={{ transform: `translate(${left + note.spot.col * cell}px, ${top + note.spot.row * cell}px)` }}
            tabIndex={-1}
            aria-hidden="true"
            disabled={!shown}
            onClick={() => choose(i)}>
            {note.spot.lines.map(line => (
              <span key={line}>{line}</span>
            ))}
          </button>
        )
      })}

      {[...world.places.keys()].map(i => {
        const place = world.places[i]
        const chosen = i === cursor.slot && !done
        const state =
          (right(card, letters, i) ? ' st-filled' : '') + (place.open ? '' : ' st-shut') + (chosen ? ' st-chosen' : '')
        return (
          <button
            key={i}
            className={'st-slot st-blank' + (place.down ? ' st-down' : '') + state}
            style={{
              width: (place.down ? 1 : place.size) * cell,
              height: (place.down ? place.size : 1) * cell,
              transform: `translate(${left + place.col * cell}px, ${top + place.row * cell}px)`,
            }}
            disabled={!place.open || done}
            data-slot={i}
            aria-pressed={chosen}
            aria-label={`${place.size} letters ${place.down ? 'down' : 'across'}. ${known(card, world, letters, i) || read.includes(i) ? card.clues[i].text : card.clues[i].away} ${letters[i].replaceAll(' ', '–')}`}
            onClick={e => touchSlot(e, i)}>
            {[...letters[i]].map((letter, k) => (
              <span
                key={k}
                className={
                  (chosen && k === cursor.index && !taken ? 'st-cursor ' : '') +
                  (letter === ' ' ? '' : 'st-inked') +
                  (lent(i, k) ? ' st-lent' : '')
                }
                style={place.down ? { top: k * cell } : { left: k * cell }}>
                <i>{letter}</i>
              </span>
            ))}
          </button>
        )
      })}

      {touch ? (
        <div className="st-keys">
          {keys.map((row, r) => (
            <div key={row}>
              {[...row].map(letter => (
                <button
                  key={letter}
                  tabIndex={-1}
                  onClick={() => {
                    initAudio()
                    type(letter)
                  }}>
                  {letter}
                </button>
              ))}
              {r === 2 && (
                <button className="st-erase" tabIndex={-1} aria-label="Erase" onClick={erase}>
                  <Delete />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <ol className="st-clues">
          {card.clues.map((item, i) => {
            const open = world.places[i].open
            const readable = known(card, world, letters, i) || read.includes(i)
            return (
              <li key={i} className={open ? undefined : 'st-shut'}>
                <button
                  className={
                    (i === cursor.slot ? 'st-chosen' : '') +
                    (right(card, letters, i) ? ' st-taken' : '') +
                    (readable ? '' : ' st-away')
                  }
                  disabled={!open}
                  tabIndex={-1}
                  onClick={() => choose(i)}>
                  {readable ? item.text : item.away}
                </button>
              </li>
            )
          })}
        </ol>
      )}

      <Frame
        label={'Written, no. ' + (index + 1)}
        title={card.title}
        next={index + 1 < written.length ? 'Next' : 'Done'}
        done={done}
        onAgain={() => {
          playSound('reset')
          onLetters(blank(card), [], false)
          choose(0, blank(card))
        }}
        onNext={onNext}
      />
      <div className="sr-only" role="status">
        {done ? card.title + ' is finished.' : ''}
      </div>
    </div>
  )
}
