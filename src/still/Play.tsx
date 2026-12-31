import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { initAudio, playSound } from '../audio'
import { postcards } from './boards'
import { COLUMNS, ROWS, seat, worldOf } from './engine'
import { Bar, Frame } from './Frame'
import { Scene } from './Scene'
import { type Size, useSize } from './useSize'

/** Fit the grid above the shore, or beside it when the window is short and wide. */
function plan({ width, height }: Size, words: string[]) {
  const beside = width > height * 1.2 && height < 640
  const head = beside ? 62 : Math.max(112, height * 0.142)
  const tray = beside ? 22 : Math.max(150, height * 0.19)
  const room = beside ? width * 0.6 : width
  const cell = Math.floor(Math.min((room - 30) / COLUMNS, (height - head - tray) / ROWS, 78))
  const spare = height - head - tray - cell * ROWS
  const top = Math.round(head + spare * 0.32)
  const left = Math.round((room - cell * COLUMNS) / 2)

  // Waiting words lie on the shore, set as words rather than spread to the grid.
  const size = Math.min(1, 46 / cell)
  const pitch = Math.round(cell * size * 0.74)
  const gap = Math.round(pitch * 1.05)
  const across = beside ? width - room - 24 : Math.min(width - 32, 760)
  const rows: { word: number; width: number }[][] = [[]]
  words.forEach((word, i) => {
    const wide = word.length * pitch
    const row = rows[rows.length - 1]
    const used = row.reduce((sum, item) => sum + item.width + gap, 0)
    if (
      row.length &&
      (used + wide > across ||
        (row.length === 3 && words.length <= 6 && width < 700) ||
        row.length === (width < 700 ? 3 : 4))
    )
      rows.push([{ word: i, width: wide }])
    else row.push({ word: i, width: wide })
  })
  const line = beside
    ? Math.min(64, (height - 116) / rows.length)
    : Math.min(58, (tray + spare * 0.68 - 26) / rows.length)
  const start = beside
    ? 104 + (height - 116 - rows.length * line) / 2
    : top + cell * ROWS + (height - top - cell * ROWS - rows.length * line) / 2 + 4
  const home: { x: number; y: number }[] = []
  rows.forEach((row, r) => {
    let x =
      (beside ? room : 0) + ((beside ? width - room : width) - row.reduce((s, item) => s + item.width + gap, -gap)) / 2
    for (const item of row) {
      home[item.word] = { x, y: start + r * line }
      x += item.width + gap
    }
  })
  return { beside, top, left, cell, size, pitch, line, home, tray }
}

type Drag = { word: number; x: number; y: number; over: number; moved: boolean }
type Props = {
  index: number
  seats: number[]
  muted: boolean
  onSeats: (seats: number[], done: boolean) => void
  onMute: () => void
  onWall: () => void
  onNext: () => void
}

export function Play({ index, seats, muted, onSeats, onMute, onWall, onNext }: Props) {
  const card = postcards[index]
  const stage = useRef<HTMLDivElement>(null)
  const size = useSize(stage)
  const [drag, setDrag] = useState<Drag>()
  const [held, setHeld] = useState(-1)
  const [last, setLast] = useState(-1)
  const [hint, setHint] = useState(-1)
  const press = useRef({ x: 0, y: 0 })
  /** A drag ends with a click of its own, which must not pick the word up again. */
  const dragged = useRef(false)

  useEffect(() => {
    if (hint < 0) return
    const timer = window.setTimeout(() => setHint(-1), 5200)
    return () => window.clearTimeout(timer)
  }, [hint])

  const world = useMemo(() => worldOf(card, seats), [card, seats])
  const at = useMemo(() => plan(size, card.words), [size, card])
  const { cell, left, top } = at
  const view = [(-left / cell) * 100, (-top / cell) * 100, (size.width / cell) * 100, (size.height / cell) * 100]
    .map(n => n.toFixed(1))
    .join(' ')
  const done = world.done && !drag

  function put(word: number, slot: number) {
    const next = seat(card, seats, word, slot)
    const after = worldOf(card, next)
    setLast(word)
    setHeld(-1)
    setHint(-1)
    onSeats(next, after.done)
    if (after.done) playSound('win')
    else if (slot < 0) playSound('undo')
    else playSound(after.clashes.size > world.clashes.size ? 'drop' : 'match')
  }

  /** The open slot whose middle is nearest the middle of the carried word. */
  function under(word: number, x: number, y: number) {
    let best = -1
    let reach = cell * 1.45
    world.places.forEach((place, i) => {
      if (!place.open || place.size !== card.words[word].length) return
      const px = left + (place.col + (place.down ? 0.5 : place.size / 2)) * cell
      const py = top + (place.row + (place.down ? place.size / 2 : 0.5)) * cell
      // The finger may be anywhere along the slot, not just at its middle.
      const alongX = place.down ? 0 : Math.min(Math.abs(x - px), place.size * cell * 0.36)
      const alongY = place.down ? Math.min(Math.abs(y - py), place.size * cell * 0.36) : 0
      const away = Math.hypot(Math.abs(x - px) - alongX, Math.abs(y - py) - alongY) + (alongX + alongY) * 0.3
      if (away < reach) {
        reach = away
        best = i
      }
    })
    return best
  }

  function down(e: PointerEvent<HTMLButtonElement>, word: number) {
    if (done || e.button) return
    initAudio()
    e.currentTarget.setPointerCapture(e.pointerId)
    press.current = { x: e.clientX, y: e.clientY }
    dragged.current = false
    const box = stage.current!.getBoundingClientRect()
    setDrag({ word, x: e.clientX - box.left, y: e.clientY - box.top, over: -1, moved: false })
  }
  function slide(e: PointerEvent<HTMLButtonElement>) {
    if (!drag) return
    const moved = drag.moved || Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 6
    if (!moved) return
    if (!drag.moved) {
      playSound('pick')
      setHeld(-1)
      dragged.current = true
    }
    const box = stage.current!.getBoundingClientRect()
    const x = e.clientX - box.left
    const y = e.clientY - box.top - (e.pointerType === 'touch' ? cell * 0.75 : 0)
    setDrag({ ...drag, x, y, moved, over: under(drag.word, x, y) })
  }
  function up() {
    if (!drag) return
    if (drag.moved) put(drag.word, drag.over)
    setDrag(undefined)
  }
  // Clicks also arrive from the keyboard, so choosing a word lives here.
  function choose(word: number) {
    if (dragged.current) {
      dragged.current = false
      return
    }
    if (done) return
    initAudio()
    if (held === word) {
      if (seats[word] >= 0) put(word, -1)
      else setHeld(-1)
    } else if (held >= 0 && seats[word] >= 0 && card.words[held].length === card.words[word].length)
      put(held, seats[word])
    else {
      playSound('pick')
      setHeld(word)
    }
  }
  function help() {
    initAudio()
    playSound('hint')
    // Point at something that already has somewhere to go.
    const wrong = card.words.map((_, w) => w).filter(w => seats[w] !== card.answer[w])
    setHint(wrong.find(w => world.places[card.answer[w]].open) ?? wrong[0] ?? -1)
  }

  function again() {
    playSound('reset')
    onSeats(
      card.words.map(() => -1),
      false,
    )
  }

  const carried = drag?.moved ? drag.word : held
  return (
    <div
      ref={stage}
      className={`st-stage st-${card.family} st-${world.hour}${done ? ' st-done' : ''}${at.beside ? ' st-beside' : ''}`}
      style={{ '--cell': cell + 'px', '--tray': at.tray + 'px' } as CSSProperties}>
      <Scene card={card} world={world} seats={seats} view={view} />
      <div className="st-grain" />

      <Bar title={card.title} muted={muted} done={done} onWall={onWall} onMute={onMute} onHelp={help} />
      <p className="st-line">{card.line}</p>

      {world.places.map((place, i) => {
        const filled = seats.includes(i)
        const fits = carried >= 0 && card.words[carried].length === place.size && place.open
        const state =
          (filled ? ' st-filled' : '') +
          (place.open ? '' : ' st-shut') +
          (fits ? ' st-fits' : '') +
          (drag?.over === i ? ' st-over' : '') +
          (hint >= 0 && card.answer[hint] === i ? ' st-hinted' : '')
        return (
          <button
            key={i}
            className={'st-slot' + (place.down ? ' st-down' : '') + state}
            style={{
              width: (place.down ? 1 : place.size) * cell,
              height: (place.down ? place.size : 1) * cell,
              transform: `translate(${left + place.col * cell}px, ${top + place.row * cell}px)`,
            }}
            tabIndex={held >= 0 && fits ? 0 : -1}
            disabled={held < 0 || !fits}
            aria-label={`${place.size} letters ${place.down ? 'down' : 'across'}, row ${place.row + 1}, column ${place.col + 1}`}
            onClick={() => put(held, i)}
          />
        )
      })}

      {card.words.map((word, w) => {
        const lifted = drag?.moved && drag.word === w
        const slot = lifted ? drag.over : seats[w]
        const place = world.places[slot]
        const upright = !!place?.down
        const inGrid = lifted ? slot >= 0 : slot >= 0
        const scale = lifted || inGrid ? 1 : at.size
        const pitch = lifted || inGrid ? cell : at.pitch
        let x = at.home[w].x
        let y = at.home[w].y
        if (lifted) {
          x = drag.x - (upright ? cell / 2 : (word.length * cell) / 2)
          y = drag.y - (upright ? (word.length * cell) / 2 : cell / 2)
        } else if (place) {
          x = left + place.col * cell
          y = top + place.row * cell
        }
        const cellSize = cell * scale
        const state =
          (lifted ? ' st-lifted' : '') +
          (inGrid && !lifted ? ' st-seated' : '') +
          (place && !place.open ? ' st-shut' : '') +
          (held === w ? ' st-held' : '') +
          (hint === w ? ' st-hinted' : '') +
          (last === w ? ' st-quick' : '')
        return (
          <button
            key={word}
            className={'st-word' + state}
            data-word={word}
            aria-label={word.toLowerCase() + (seats[w] >= 0 ? ', placed' : '')}
            aria-pressed={held === w}
            style={{
              width: upright ? cellSize : word.length * pitch,
              height: upright ? word.length * pitch : inGrid || lifted ? cell : at.line,
              transform: `translate(${x}px, ${y}px)`,
            }}
            onPointerDown={e => down(e, w)}
            onPointerMove={slide}
            onPointerUp={up}
            onPointerCancel={() => setDrag(undefined)}
            onClick={() => choose(w)}>
            {[...word].map((letter, i) => {
              const spot =
                place && (place.down ? place.row + i : place.row) * COLUMNS + (place.down ? place.col : place.col + i)
              const clash = !lifted && spot !== undefined && world.clashes.has(spot)
              const middle = inGrid || lifted ? cell / 2 : at.line / 2
              const lx = upright ? cell / 2 : (i + 0.5) * pitch
              const ly = upright ? (i + 0.5) * pitch : middle
              const nudge = clash ? cell * 0.2 * (upright ? 1 : -1) : 0
              return (
                <span
                  key={i}
                  className={clash ? 'st-clash' : undefined}
                  style={{
                    transform: `translate(${lx + nudge}px, ${ly + nudge}px) translate(-50%, -50%) scale(${clash ? 0.56 : scale})`,
                  }}>
                  {letter}
                </span>
              )
            })}
          </button>
        )
      })}

      <Frame
        label={'No. ' + (index + 1)}
        title={card.title}
        next={index + 1 < postcards.length ? 'Next' : 'Done'}
        done={done}
        onAgain={again}
        onNext={onNext}
      />
      <div className="sr-only" role="status">
        {done ? card.title + ' is finished.' : world.clashes.size ? 'Two words disagree where they cross.' : ''}
      </div>
    </div>
  )
}
