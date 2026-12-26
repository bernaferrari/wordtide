import { portuguese } from './books'
import { t } from './books/copy'
import { useMemo, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, Ref } from 'react'
import { partner, playRows } from './game/pieces'
import { Anchor, Link2 } from 'lucide-react'
import { Contour } from './Contour'
import type { Level, Placement, Pos } from './game/types'
import { analyze, cells, samePlacement } from './game/rules'
import { keyOf, nudge, sameCell, turn } from './game/movement'
import type { Move } from './game/movement'
import { playSound } from './audio'
import { captureTurn, finishTurn } from './motion'
import { dragTargets, getDrag, litCells } from './game/drag'
import type { Gesture, Drag } from './game/drag'
import type { Guide } from './game/guide'

type Props = {
  ref: Ref<HTMLDivElement>
  level: Level
  board: Placement[]
  hint: Move | null
  guide: Guide | null
  onMove: (move: Move) => void
  onMessage: (message: string) => void
  onBoardPress: () => void
  blocked: boolean
  editing?: boolean
  design?: Level
}

function at({ x, y }: Pos): CSSProperties {
  return { transform: 'translate3d(calc(var(--cell) * ' + x + '), calc(var(--cell) * ' + y + '), 0)' }
}

const directions: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

export function Board({
  ref,
  level,
  board,
  hint,
  guide,
  onMove,
  onMessage,
  onBoardPress,
  blocked,
  editing,
  design,
}: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const gesture = useRef<
    | (Gesture & {
        preview?: Drag
        snap?: { drop: Drag; x: number; y: number; time: number }
      })
    | null
  >(null)
  const [held, setHeld] = useState<Gesture | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const { won, crossings, groups } = analyze(level, board)

  function stop() {
    gesture.current = null
    setHeld(null)
    setDrag(null)
  }
  const cancelled = useRef<number | null>(null)
  function cancel() {
    if (gesture.current?.dragging) cancelled.current = gesture.current.index
    stop()
  }
  // A cancelled pointer is often followed immediately by a new grab at
  // the original position. Restore the painted hit area before that event.
  useLayoutEffect(() => {
    if (drag || cancelled.current === null) return
    const word = grid.current!.querySelectorAll('.word')[cancelled.current]
    cancelled.current = null
    if (word) finishTurn(word)
  }, [drag])

  // A rotating tile can lose capture before pointerup. Keep tracking this
  // pointer across the window until a real release, cancellation or blur.
  const track = useEffectEvent((e: globalThis.PointerEvent) => {
    if (e.pointerId !== gesture.current?.pointer) return
    if (e.type === 'pointercancel') cancel()
    else if (e.type === 'pointerup' || (e.pointerType === 'mouse' && e.buttons === 0)) release(e)
    else move(e)
  })
  useEffect(() => {
    window.addEventListener('pointermove', track, true)
    window.addEventListener('pointerup', track, true)
    window.addEventListener('pointercancel', track, true)
    const abort = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('keydown', abort)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('pointermove', track, true)
      window.removeEventListener('pointerup', track, true)
      window.removeEventListener('pointercancel', track, true)
      window.removeEventListener('keydown', abort)
      window.removeEventListener('blur', cancel)
    }
  }, [])
  // Cancel any active grab when the board is replaced or a dialog opens.
  useLayoutEffect(() => stop, [board, blocked])

  const handoff = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => {
    handoff.current?.()
    handoff.current = undefined
  }, [board, drag])

  function carry(index: number, pivot: number, duration: number) {
    const words = grid.current!.querySelectorAll<HTMLElement>('.word')
    const other = level.linked?.includes(index) && level.linked.find(i => i !== index)
    // Both arms of a linked pair rotate about their shared letter.
    if (typeof other !== 'number') {
      handoff.current = captureTurn(words[index], pivot, duration)
      return
    }
    const own = tiles[index].findIndex(p => tiles[other].some(q => sameCell(p, q)))
    const turnWord = captureTurn(words[index], own, duration)
    const joint = tiles[other].findIndex(p => tiles[index].some(q => sameCell(p, q)))
    const turnOther = captureTurn(words[other], joint, duration)
    handoff.current = () => {
      turnWord?.()
      turnOther?.()
    }
  }

  function rotate(index: number, pivot: number) {
    const to = turn(level, board, index, pivot)
    if (!to) return onMessage(t('Make room to turn this word.'))
    const end = cells(level.words[index], to)
    const joint = cells(level.words[index], board[index]).findIndex((p, i) => sameCell(p, end[i]))
    carry(index, joint < 0 ? pivot : joint, 184)
    onMove({ index, to })
  }

  function start(e: PointerEvent<HTMLDivElement>) {
    if (blocked || !e.isPrimary || e.button !== 0 || gesture.current) return
    const element = e.target as Element
    const button = element.closest('button')
    if (button && !button.matches('.word')) return
    const rect = e.currentTarget.getBoundingClientRect()
    const size = rect.width / 9
    const origin = { x: rect.left + size / 2, y: rect.top + size / 2 }
    const words = e.currentTarget.querySelectorAll<HTMLButtonElement>('.word')
    let index = button ? Array.from(words).indexOf(button) : -1
    const tile = element.closest<HTMLElement>('[data-letter]')
    let pivot = Number(tile?.dataset.letter ?? 0)
    const hit = tile?.getBoundingClientRect()
    let center = hit && { x: hit.left + hit.width / 2, y: hit.top + hit.height / 2 }
    if (index < 0 || level.fixed.includes(index)) {
      // A second grab can beat the artwork to its destination. Also accept
      // the committed cells, but never steal another movable word's hit.
      let nearest = 0.5 + Math.min(0.16, 5 / size)
      tiles.forEach((row, i) => {
        if (level.fixed.includes(i)) return
        row.forEach((p, j) => {
          const cx = origin.x + p.x * size
          const cy = origin.y + p.y * size
          const distance = Math.max(Math.abs(e.clientX - cx), Math.abs(e.clientY - cy)) / size
          if (distance > nearest) return
          nearest = distance
          index = i
          pivot = j
          center = { x: cx, y: cy }
        })
      })
    }
    if (index < 0) return
    if (level.fixed.includes(index)) {
      onMessage(
        portuguese
          ? level.words[index] + ' está fixa. Mova as outras palavras.'
          : level.words[index] + ' is anchored. Move the other words to it.',
      )
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = {
      started: e.timeStamp,
      offset: center && { x: (e.clientX - center.x) / size, y: (e.clientY - center.y) / size },
      pointer: e.pointerId,
      index,
      x: e.clientX,
      y: e.clientY,
      size,
      origin,
      pivot,
      targets: dragTargets(level, board, index, pivot),
      dragging: false,
    }
    setHeld({ ...gesture.current })
  }

  function move(e: globalThis.PointerEvent) {
    const active = gesture.current
    if (!active || active.pointer !== e.pointerId || blocked) return
    if (!active.dragging) {
      if (Math.hypot(e.clientX - active.x, e.clientY - active.y) < 5) return
      active.dragging = true
      playSound('pick')
    }
    const preview = getDrag(active, e, level, board)
    // Don't start an animation on each pointermove. While sliding freely
    // the button tracks the pointer, even as a prior rotation settles.
    const previous = drag?.position ?? board[active.index]
    const leaving = active.locked && !preview.snapped
    if (
      previous.vertical !== preview.position.vertical ||
      leaving ||
      (!drag &&
        grid
          .current!.querySelectorAll('.word')
          [active.index].getAnimations({ subtree: true })
          .some(a => a.id === 'word-turn'))
    ) {
      carry(active.index, active.pivot, preview.snapped ? 130 : 100)
    }
    active.locked = preview.snapped ? preview.target : undefined
    active.contact = { x: e.clientX, y: e.clientY }
    active.preview = preview
    if (preview.snapped) active.snap = { drop: preview, x: e.clientX, y: e.clientY, time: e.timeStamp }
    else if (preview.valid) active.snap = undefined
    setDrag(preview)
  }

  function release(e: globalThis.PointerEvent) {
    const active = gesture.current
    if (!active || active.pointer !== e.pointerId) return
    stop()
    if (blocked) return
    const { index } = active
    if (!active.dragging && Math.hypot(e.clientX - active.x, e.clientY - active.y) < 5) {
      rotate(index, active.pivot)
      return
    }
    // The outline is a promise. A release may carry stale coordinates or
    // arrive before React paints the last move. Commit the same object we
    // used for the preview. Only resolve a new drop if none was available.
    const { preview, snap, contact } = active
    const recent =
      snap &&
      contact &&
      e.timeStamp - snap.time < 95 &&
      Math.hypot(contact.x - snap.x, contact.y - snap.y) < active.size * 1.35
    const { target, valid } =
      preview?.valid && !samePlacement(preview.target, board[index])
        ? preview
        : recent
          ? snap.drop
          : getDrag(active, e, level, board)
    const destination = valid ? target : board[index]
    const visible = drag?.position ?? board[index]
    if (visible.vertical !== destination.vertical || (drag?.snapped && !samePlacement(visible, destination))) {
      carry(index, active.pivot, 145)
    }
    if (!valid) {
      onMessage(t('Cross the words at matching letters.'))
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

  const tiles = board.map((p, i) => cells(level.words[i], p))
  const starPoints = design?.stars ?? level.stars
  const stars = starPoints && new Set(starPoints.map(keyOf))
  const occupied = stars && new Set(tiles.flatMap((word, i) => (i === drag?.index ? [] : word.map(keyOf))))
  const paired = drag && partner(level, drag.index, drag.position)
  const pairedDrop = drag && partner(level, drag.index, drag.target)
  const movingCells = drag ? [...tiles[drag.index], ...(paired ? tiles[paired.index] : [])] : []
  const pair = level.linked ?? design?.linked
  const pivot = pair && tiles[pair[0]].find(p => tiles[pair[1]].some(c => sameCell(p, c)))
  const otherPreview = pairedDrop ? cells(level.words[pairedDrop.index], pairedDrop.to) : []
  const crossed = new Set(crossings.filter(p => !movingCells.some(q => sameCell(p, q))).map(keyOf))
  const preview = drag ? cells(level.words[drag.index], drag.target) : []
  const snapped = drag?.snapped
  // Guidance can show every fit. In ordinary play only confirm the slot
  // actually under the hand. Never narrow the gesture's magnetic targets.
  const activeSlot = snapped ? drag.target : null
  const guided =
    !!guide || !!hint || !!level.custom || !!level.openWater || !!level.stars || !!level.fog || !!level.linked
  const highlight = useMemo(() => {
    if (!held || guided) return held
    if (!activeSlot) return null
    return { ...held, targets: held.targets.filter(({ to }) => samePlacement(to, activeSlot)) }
  }, [held, guided, activeSlot])
  const lit = litCells(highlight?.targets ?? [])
  const outline = hint ?? guide?.outline
  const otherHint = outline && partner(level, outline.index, outline.to)
  const guidance = !held && !outline ? guide : null

  return (
    <div
      ref={ref}
      data-parking={playRows(level) > 9 || undefined}
      style={level.fog ? ({ '--veil': 1 - crossings.length / (level.words.length - 1) } as CSSProperties) : undefined}
      className={
        'board-shell' +
        (level.fog || design?.fog ? ' mist' : '') +
        (won && !editing ? ' solved' : '') +
        (drag ? ' dragging' : '')
      }
      onPointerDown={e => {
        if ((won && !editing) || (e.target as HTMLElement).closest('button') === null) onBoardPress()
      }}>
      <div
        ref={grid}
        className="board"
        role="group"
        aria-label={
          editing
            ? 'Puzzle layout'
            : playRows(level) > 9
              ? t('9 by 9 word puzzle with two extra rows below for loose words')
              : '9 by 9 word puzzle'
        }
        onPointerDown={start}
        onContextMenu={e => e.preventDefault()}>
        <Contour level={level} board={board} held={highlight} />
        {drag &&
          [...preview, ...otherPreview].map((p, i) => (
            <span key={i} className={'outline ' + (drag.valid ? 'allowed' : 'forbidden')} style={at(p)} />
          ))}
        {board.map((from, index) => {
          const word = level.words[index]
          const pinned = level.fixed.includes(index)
          const moving = drag && (drag.index === index || paired?.index === index)
          const suggested = outline?.index === index || otherHint?.index === index
          const p = paired?.index === index ? paired.to : moving ? drag.position : from
          const linked = level.linked?.includes(index)
          const other = linked && level.linked?.find(n => n !== index)
          const group = groups.find(g => g.includes(index))!
          const tone =
            !editing && !won && !moving && group.length > 1 && (!drag || !group.includes(drag.index))
              ? Math.min(...group)
              : moving && linked
                ? level.linked![0]
                : index
          const classes = [
            'word',
            'color-' + tone,
            p.vertical && 'vertical',
            pinned && 'fixed',
            moving && 'moving',
            moving && snapped && 'snapped',
            !hint && guide?.index === index && 'guided',
            guidance?.whole && guidance.index === index && 'whole',
            suggested && !drag && 'suggested',
            moving && !drag.valid && 'invalid',
          ]
          const status = portuguese
            ? (pinned ? 'fixa, ' : '') +
              (from.vertical ? 'vertical' : 'horizontal') +
              ' a partir da linha ' +
              (from.y + 1) +
              ', coluna ' +
              (from.x + 1)
            : (typeof other === 'number' ? 'linked with ' + level.words[other] + ', ' : '') +
              (pinned ? 'anchored, ' : '') +
              (from.vertical ? 'down' : 'across') +
              ' from row ' +
              (from.y + 1) +
              ', column ' +
              (from.x + 1)
          return (
            <button
              key={word + index}
              className={classes.filter(Boolean).join(' ')}
              style={{ ...at(p), '--length': word.length } as CSSProperties}
              data-word={word}
              aria-label={word + ', ' + status}
              aria-disabled={blocked || pinned}
              aria-describedby="controls-info"
              onKeyDown={e => key(e, index)}
              onClick={e => {
                if (blocked || e.detail !== 0 || gesture.current) return
                if (pinned) onMessage(word + (portuguese ? ' está fixa.' : ' is anchored.'))
                else rotate(index, Math.floor((word.length - 1) / 2))
              }}>
              <span className="word-body" aria-hidden="true">
                <span className="strip">
                  {tiles[index].map((pos, i) => {
                    const id = keyOf(pos)
                    const hinge = pivot && (!editing || !drag) && sameCell(pos, pivot)
                    const joint =
                      hinge ||
                      (moving
                        ? drag.valid && lit.has(keyOf((paired?.index === index ? otherPreview : preview)[i]))
                        : crossed.has(id))
                    const star = !moving && stars?.has(id)
                    const target = !moving && lit.has(id)
                    const focus =
                      guidance &&
                      !guidance.whole &&
                      ((guidance.index === index && sameCell(guidance.start, pos)) ||
                        (guidance.end && sameCell(guidance.end, pos)))
                    return (
                      <span
                        key={i}
                        aria-hidden="true"
                        data-letter={i}
                        className={[
                          'tile',
                          star && 'sky-letter',
                          joint && 'joined',
                          target && 'joinable',
                          focus && 'focus-pair',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={at({ x: i, y: 0 })}>
                        <span className="face">
                          {word[i]}
                          {hinge && <Link2 className="hinge" aria-hidden="true" />}
                        </span>
                      </span>
                    )
                  })}
                </span>
              </span>
            </button>
          )
        })}
        {starPoints?.map(point => {
          const id = keyOf(point)
          return (
            <span
              key={'star' + id}
              aria-hidden="true"
              className={'star-point' + (crossed.has(id) ? ' lit' : '') + (occupied?.has(id) ? ' occupied' : '')}
              style={at(point)}>
              <i />
            </span>
          )
        })}
        {level.fixed.map(index => {
          const point = tiles[index].find(p => !stars?.has(keyOf(p)))
          return (
            <span
              key={index}
              aria-hidden="true"
              className={'anchor-marker color-' + index}
              style={at(point ?? board[index])}>
              <span className="pin">
                <Anchor size="72%" strokeWidth={2.5} />
              </span>
            </span>
          )
        })}
        {crossings
          .filter(p => crossed.has(keyOf(p)) && (!pivot || !sameCell(p, pivot)) && (!stars || stars.has(keyOf(p))))
          .map(p => (
            <span key={keyOf(p)} className="glint" aria-hidden="true" style={at(p)}>
              <i />
              <i />
              <b />
              <b />
              <b />
            </span>
          ))}
        {otherHint && !drag && (
          <button
            aria-label={'Place linked pair'}
            onClick={() => onMove(otherHint)}
            className={'linked-preview' + (otherHint.to.vertical ? ' vertical' : '')}
            style={{ ...at(otherHint.to), '--length': level.words[otherHint.index].length } as CSSProperties}
          />
        )}
        {outline && (!drag || drag.index === outline.index) && (
          <button
            className={
              'suggestion color-' + outline.index + (outline.to.vertical ? ' vertical' : '') + (drag ? ' in-use' : '')
            }
            aria-label={
              portuguese
                ? 'Colocar ' + level.words[outline.index] + ' aqui'
                : 'Place ' + level.words[outline.index] + ' here'
            }
            onClick={() => onMove(outline)}
            style={{ ...at(outline.to), '--length': level.words[outline.index].length } as CSSProperties}>
            {cells(level.words[outline.index], outline.to).map((p, i) => {
              const overlap = board.findIndex((from, j) => cells(level.words[j], from).some(c => sameCell(c, p)))
              const mode = overlap === outline.index ? ' behind' : overlap === -1 ? '' : ' existing'
              return (
                <span
                  key={i}
                  className={'ghost' + mode}
                  aria-hidden="true"
                  style={at({ x: p.x - outline.to.x, y: p.y - outline.to.y })}>
                  {overlap === -1 ? level.words[outline.index][i] : null}
                </span>
              )
            })}
          </button>
        )}
      </div>
      <span id="controls-info" className="sr-only">
        {t('Drag to move or use the arrow keys. Tap or press Enter to rotate.')}
        {level.stars?.map(p => ` Star at row ${p.y + 1}, column ${p.x + 1}${crossed.has(keyOf(p)) ? ', lit' : ''}.`)}
      </span>
    </div>
  )
}
