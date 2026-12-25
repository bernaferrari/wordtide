import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { Anchor } from 'lucide-react'
import { Contour } from './Contour'
import { shapeFor } from './game/shapes'
import type { Level, Placement, Pos } from './game/types'
import { analyze, cells, samePlacement } from './game/rules'
import { keyOf, nudge, sameCell, turn } from './game/movement'
import type { Move } from './game/movement'
import { playSound } from './audio'
import { dragTargets, getDrag, litCells } from './game/drag'
import type { Gesture, Drag } from './game/drag'
import type { Guide } from './game/guide'

type Props = {
  level: Level
  board: Placement[]
  hint: Move | null
  guide: Guide | null
  onMove: (move: Move) => void
  onMessage: (message: string) => void
  onCancelHint: () => void
  blocked: boolean
}

function at({ x, y }: Pos): CSSProperties {
  return { transform: 'translate3d(calc(var(--cell) * ' + x + '), calc(var(--cell) * ' + y + '), 0)' }
}

function Rock() {
  return (
    <svg viewBox="0 0 60 60" fill="none" className="rock" aria-label="Rock" role="img">
      <path d="M30 3 57 30 30 57 3 30Z" fill="currentColor" opacity=".22"/>
      <path d="M30 3 57 30 30 57 3 30Z M16.5 16.5 43.5 43.5 M43.5 16.5 16.5 43.5" stroke="currentColor" strokeWidth="2"/>
    </svg>
  )
}

const directions: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
}

export function Board({ level, board, hint, guide, onMove, onMessage, onCancelHint, blocked }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const [held, setHeld] = useState<Gesture | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const { won, crossings, groups } = analyze(level, board)

  function stop() {
    gesture.current = null
    setHeld(null)
    setDrag(null)
  }
  useEffect(() => {
    const abort = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') stop()
    }
    window.addEventListener('keydown', abort)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', abort)
      window.removeEventListener('blur', stop)
    }
  }, [])
  useEffect(() => { stop() }, [board, blocked])

  function rotate(index: number, pivot: number) {
    const to = turn(level, board, index, pivot)
    if (to) onMove({ index, to })
    else onMessage('Make room to turn this word.')
  }

  function start(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (blocked || !e.isPrimary || e.button !== 0 || gesture.current) return
    if (level.fixed.includes(index)) {
      onMessage(level.words[index] + ' is anchored. Move the other words to it.')
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    const size = grid.current!.getBoundingClientRect().width / 9
    const rect = e.currentTarget.getBoundingClientRect()
    const offset = board[index].vertical ? e.clientY - rect.top : e.clientX - rect.left
    const pivot = Math.max(0, Math.min(level.words[index].length - 1, Math.floor(offset / size)))
    gesture.current = {
      pointer: e.pointerId, index, x: e.clientX, y: e.clientY, size, pivot,
      targets: dragTargets(level, board, index, pivot), dragging: false,
    }
    setHeld(gesture.current)
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current
    if (!active || active.pointer !== e.pointerId || blocked) return
    if (!active.dragging) {
      if (Math.hypot(e.clientX - active.x, e.clientY - active.y) < 5) return
      active.dragging = true
      playSound('pick')
    }
    setDrag(getDrag(active, e, level, board))
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current
    if (!active || active.pointer !== e.pointerId) return
    stop()
    if (blocked) return
    const { index } = active
    if (!active.dragging && Math.hypot(e.clientX - active.x, e.clientY - active.y) < 5) {
      rotate(index, active.pivot)
      return
    }
    const { target, valid } = getDrag(active, e, level, board)
    if (!valid) {
      const points = cells(level.words[index], target)
      const onRock = points.some(p => level.rocks.some(rock => sameCell(rock, p)))
      const outside = !level.frame && points.some(p => !shapeFor(level)[p.y][p.x])
      onMessage(onRock ? 'A reef is in the way. Try another spot.' : outside ? 'Keep the word inside the outline.' : 'Cross at matching letters, one word across and one down.')
      playSound('error')
    } else if (!samePlacement(target, board[index])) {
      onMove({ index, to: target })
    } else {
      playSound('drop')
    }
  }

  function key(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (blocked || gesture.current || level.fixed.includes(index)) return
    const delta = directions[e.key]
    if (delta) {
      e.preventDefault()
      const to = nudge(level, board, index, ...delta)
      if (to) onMove({ index, to })
      else playSound('error')
    }
  }

  const movingCells = drag ? cells(level.words[drag.index], board[drag.index]) : []
  const crossed = new Set(crossings.filter(p => !movingCells.some(q => sameCell(p, q))).map(keyOf))
  const preview = drag ? cells(level.words[drag.index], drag.target) : []
  const lit = held ? litCells(held.targets) : new Set<number>()
  const outline = hint ?? guide?.outline
  const guidance = !held && !outline ? guide : null
  const pearlKeys = new Set(level.pearls.map(keyOf))

  return (
    <div className={'board-shell' + (won ? ' solved' : '') + (drag ? ' dragging' : '')}
      onPointerDown={e => { if ((e.target as HTMLElement).closest('button') === null) onCancelHint() }}>
      <div ref={grid} className="board" role="group" aria-label="9 by 9 word puzzle"
        onContextMenu={e => e.preventDefault()}>
        <Contour level={level} />
        {level.rocks.map(p => <span key={keyOf(p)} className="special" style={at(p)}><Rock /></span>)}
        {level.pearls.map(p => <span key={keyOf(p)} className="special" style={at(p)}><span className="pearl" role="img" aria-label="Pearl" /></span>)}
        {drag && preview.map((p, i) =>
          <span key={i} className={'outline ' + (drag.valid ? 'allowed' : 'forbidden')} style={at(p)} />
        )}
        {board.map((from, index) => {
          const word = level.words[index]
          const pinned = level.fixed.includes(index)
          const moving = drag?.index === index
          const suggested = outline?.index === index
          const p = moving ? drag.position : from
          const group = groups.find(g => g.includes(index))!
          const tone = !won && !drag && group.length > 1 ? Math.min(...group) : index
          const classes = ['word', 'color-' + tone, p.vertical && 'vertical', pinned && 'fixed',
            moving && 'moving', !hint && guide?.index === index && 'guided', suggested && !drag && 'suggested', moving && !drag.valid && 'invalid']
          const status = (pinned ? 'anchored, ' : '') + (from.vertical ? 'down' : 'across') +
            ' from row ' + (from.y + 1) + ', column ' + (from.x + 1)
          return (
            <button key={word + index} className={classes.filter(Boolean).join(' ')}
              style={{ ...at(p), '--length': word.length } as CSSProperties}
              data-word={word} aria-label={word + ', ' + status} aria-disabled={blocked || pinned}
              aria-describedby="controls-info"
              onPointerDown={e => start(e, index)} onPointerMove={move} onPointerUp={release}
              onPointerCancel={stop} onLostPointerCapture={e => { if (gesture.current?.pointer === e.pointerId) stop() }}
              onKeyDown={e => key(e, index)}
              onClick={e => {
                if (blocked || e.detail !== 0 || gesture.current) return
                if (pinned) onMessage(word + ' is anchored.')
                else rotate(index, Math.floor((word.length - 1) / 2))
              }}>
              <span className="strip" aria-hidden="true">
                {cells(word, from).map((pos, i) => {
                  const id = keyOf(pos)
                  const joint = moving ? drag.valid && lit.has(keyOf(preview[i])) : crossed.has(id)
                  const target = !moving && lit.has(id)
                  const focus = guidance && ((guidance.index === index && sameCell(guidance.start, pos)) || (guidance.end && sameCell(guidance.end, pos)))
                  const pearlHere = pearlKeys.has(moving ? keyOf(preview[i]) : id)
                  return (
                    <span key={i} aria-hidden="true"
                      className={['tile', joint && 'joined', target && 'joinable', focus && 'focus-pair', pearlHere && 'with-pearl'].filter(Boolean).join(' ')}
                      style={at({ x: i, y: 0 })}>
                      <span className="face">
                        {word[i]}
                        {pearlHere && <span className="pearl small" />}
                      </span>
                    </span>
                  )
                })}
              </span>
            </button>
          )
        })}
        {level.fixed.map(index => (
          <span key={index} aria-hidden="true" className={'anchor-marker color-' + index} style={at(board[index])}>
            <span className="pin"><Anchor size="72%" strokeWidth={2.5} /></span>
          </span>
        ))}
        {crossings.filter(p => crossed.has(keyOf(p))).map(p =>
          <span key={keyOf(p)} className="glint" aria-hidden="true" style={at(p)}>
            <i /><i />
          </span>
        )}
        {outline && (!drag || drag.index === outline.index) && (
          <button className={'suggestion color-' + outline.index + (outline.to.vertical ? ' vertical' : '') + (drag ? ' in-use' : '')}
            aria-label={'Place ' + level.words[outline.index] + ' here'} onClick={() => onMove(outline)}
            style={{ ...at(outline.to), '--length': level.words[outline.index].length } as CSSProperties}>
            {cells(level.words[outline.index], outline.to).map((p, i) => {
              const overlap = board.findIndex((from, j) => cells(level.words[j], from).some(c => sameCell(c, p)))
              const mode = overlap === outline.index ? ' behind' : overlap === -1 ? '' : ' existing'
              return (
                <span key={i} className={'ghost' + mode} aria-hidden="true"
                  style={at({ x: p.x - outline.to.x, y: p.y - outline.to.y })}>
                  {overlap === -1 ? level.words[outline.index][i] : null}
                </span>
              )
            })}
          </button>
        )}
      </div>
      <span id="controls-info" className="sr-only">Drag to move or use the arrow keys. Tap or press Enter to rotate.</span>
    </div>
  )
}
