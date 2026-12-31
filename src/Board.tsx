import { colorClass } from './game/tones'
import { portuguese } from './books'
import { t } from './books/copy'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, Ref, ReactNode } from 'react'
import { partner, playRows } from './game/pieces'
import { Anchor, Link2 } from 'lucide-react'
import { Contour } from './Contour'
import type { Level, Placement, Pos } from './game/types'
import { analyze, cells, samePlacement, slotsFor, visibleSlots } from './game/rules'
import { shiftGroup, keyOf, nudge, sameCell, turn } from './game/movement'
import type { Move } from './game/movement'
import { playSound } from './audio'
import { captureTurn, finishTurn } from './motion'
import { dragTargets, getDrag, swapTargets } from './game/drag'
import { dragFrame } from './dragFrame'
import { dragView, translate, type Pickup } from './dragView'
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
  marks?: ReadonlyMap<string, ReactNode>
  allowSwapKey?: boolean
  keepColors?: boolean
}

function at(p: Pos): CSSProperties {
  return { transform: translate(p) }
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
  marks,
  allowSwapKey,
  keepColors,
}: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const gesture = useRef<
    | (Gesture & {
        frame: ReturnType<typeof dragFrame<Drag>>
        cluster?: number[]
        timer?: number
        preview?: Drag
        painted?: Drag
        snap?: { drop: Drag; x: number; y: number; time: number }
      })
    | null
  >(null)
  const handoff = useRef<(() => void) | undefined>(undefined)
  const [held, setHeld] = useState<Pickup | null>(null)
  const view = useRef<ReturnType<typeof dragView> | null>(null)
  const { won, crossings, groups } = analyze(level, board)

  function stop() {
    clearTimeout(gesture.current?.timer)
    gesture.current?.frame.cancel()
    gesture.current = null
    setHeld(null)
  }
  function cancel() {
    if (!gesture.current) return
    const active = gesture.current
    stop()
    // A retry can arrive before a return transition would finish.
    if (active.painted) {
      const heldWords = grid.current!.querySelectorAll('.word.held')
      handoff.current = () => heldWords.forEach(finishTurn)
    }
  }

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
    window.addEventListener('resize', cancel)
    return () => {
      window.removeEventListener('pointermove', track, true)
      window.removeEventListener('pointerup', track, true)
      window.removeEventListener('pointercancel', track, true)
      window.removeEventListener('keydown', abort)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('resize', cancel)
    }
  }, [])
  // Cancel any active grab when the board is replaced or a dialog opens.
  useLayoutEffect(() => stop, [board, blocked])

  useLayoutEffect(() => {
    if (!held) return
    view.current = dragView(grid.current!, held)
    return () => {
      view.current?.clear()
      view.current = null
    }
  }, [held])

  useLayoutEffect(() => {
    handoff.current?.()
    handoff.current = undefined
  }, [board, held])

  function capture(index: number, pivot: number, duration: number) {
    const words = grid.current!.querySelectorAll<HTMLElement>('.word')
    const other = level.linked?.includes(index) && level.linked.find(i => i !== index)
    // Both arms of a linked pair rotate about their shared letter.
    if (typeof other !== 'number') {
      return captureTurn(words[index], pivot, duration)
    }
    const own = tiles[index].findIndex(p => tiles[other].some(q => sameCell(p, q)))
    const turnWord = captureTurn(words[index], own, duration)
    const joint = tiles[other].findIndex(p => tiles[index].some(q => sameCell(p, q)))
    const turnOther = captureTurn(words[other], joint, duration)
    return () => {
      turnWord?.()
      turnOther?.()
    }
  }

  function rotate(index: number, pivot: number) {
    const to = turn(level, board, index, pivot)
    if (!to) return onMessage(t('Make room to turn this word.'))
    const end = cells(level.words[index], to)
    const joint = cells(level.words[index], board[index]).findIndex((p, i) => sameCell(p, end[i]))
    handoff.current = capture(index, joint < 0 ? pivot : joint, 184)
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
      if (marks) return onMessage(portuguese ? 'Esta peça fica no lugar.' : 'This piece stays in place.')
      onMessage(
        portuguese
          ? level.words[index] + ' está fixa. Mova as outras palavras.'
          : level.words[index] + ' is anchored. Move the other words to it.',
      )
      return
    }
    setPicked(undefined)
    e.currentTarget.setPointerCapture(e.pointerId)
    const swaps = swapTargets(level, board, index)
    gesture.current = {
      frame: dragFrame(paint),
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
      swaps,
      dragging: false,
    }
    const current = gesture.current
    const cluster = groups.find(g => g.includes(index))!
    if (!editing && cluster.length > 1 && !cluster.some(j => level.fixed.includes(j))) {
      current.timer = window.setTimeout(
        () => {
          if (gesture.current !== current || current.dragging) return
          current.cluster = cluster
          setHeld({ index, from: board[index], targets: [], exchanges: [], level, guided: false, cluster, board })
          playSound('pick')
        },
        e.shiftKey ? 0 : 350,
      )
    }
    // Only mark exchanges in visible puzzle slots. Loose words can still
    // trade places without lighting up the entire tray.
    const visible = visibleSlots(level, board)
    const seats = slotsFor(level, index).filter(to => visible.includes(to))
    const exchanges =
      editing || level.openWater || level.stars || (level.voyage && !guided)
        ? []
        : swaps.filter(i => seats.some(to => samePlacement(to, board[i])))
    setHeld({ index, from: board[index], targets: gesture.current.targets, exchanges, level, guided })
  }

  // Only a change of axis or an interrupted snap needs a measurement.
  // Plain sliding is one transform write per strip, at display cadence.
  function paint(preview: Drag) {
    const active = gesture.current
    if (!active || !view.current) return
    const previous = active.painted
    const turning = (previous?.position ?? board[active.index]).vertical !== preview.position.vertical
    const leaving = previous?.snapped && !preview.snapped
    const interrupted =
      !previous &&
      grid
        .current!.querySelectorAll('.word')
        [active.index].getAnimations({ subtree: true })
        .some(a => a.id === 'word-turn')
    const resume =
      turning || leaving || interrupted ? capture(active.index, active.pivot, preview.snapped ? 130 : 100) : undefined
    view.current.paint(preview, previous)
    active.painted = preview
    resume?.()
  }

  function move(e: globalThis.PointerEvent) {
    const active = gesture.current
    if (!active || active.pointer !== e.pointerId || blocked) return
    if (!active.dragging) {
      if (Math.hypot(e.clientX - active.x, e.clientY - active.y) < 5) return
      active.dragging = true
      if (!active.cluster) playSound('pick')
    }
    if (active.cluster) {
      const from = board[active.index]
      const position = {
        ...from,
        x: from.x + (e.clientX - active.x) / active.size,
        y: from.y + (e.clientY - active.y) / active.size,
      }
      const target = { ...from, x: Math.round(position.x), y: Math.round(position.y) }
      const valid = !!shiftGroup(level, board, active.index, target)
      active.preview = { index: active.index, position, target, valid, snapped: false }
      active.frame.request(active.preview)
      return
    }
    const preview = getDrag(active, e, level, board)
    // Preserve snap history even between paints and on a same-frame lift.
    active.locked = preview.snapped ? preview.target : undefined
    active.contact = { x: e.clientX, y: e.clientY }
    active.preview = preview
    if (preview.snapped) active.snap = { drop: preview, x: e.clientX, y: e.clientY, time: e.timeStamp }
    else if (preview.valid) active.snap = undefined
    active.frame.request(preview)
  }

  function release(e: globalThis.PointerEvent) {
    const active = gesture.current
    if (!active || active.pointer !== e.pointerId) return
    if (active.cluster) {
      if (!blocked) move(e)
      stop()
      const drag = active.preview
      if (!blocked && drag?.valid && !samePlacement(board[active.index], drag.target))
        onMove({ index: active.index, to: drag.target, cluster: true })
      return
    }
    stop()
    if (blocked) return
    const { index } = active
    if (!active.dragging && Math.hypot(e.clientX - active.x, e.clientY - active.y) < 5) {
      rotate(index, active.pivot)
      return
    }
    // The outline is a promise. A release may carry stale coordinates or
    // arrive before the last frame. Commit the same object we
    // used for the preview. Only resolve a new drop if none was available.
    const { preview, snap, contact } = active
    const recent =
      snap &&
      snap.drop.swap === undefined &&
      contact &&
      e.timeStamp - snap.time < 95 &&
      Math.hypot(contact.x - snap.x, contact.y - snap.y) < active.size * 1.35
    const { target, valid, swap } =
      preview?.valid && !samePlacement(preview.target, board[index])
        ? preview
        : recent
          ? snap.drop
          : getDrag(active, e, level, board)
    const destination = valid ? target : board[index]
    const drag = active.painted
    const visible = drag?.position ?? board[index]
    if (visible.vertical !== destination.vertical || (drag?.snapped && !samePlacement(visible, destination))) {
      handoff.current = capture(index, active.pivot, 145)
    }
    if (!valid) {
      onMessage(
        marks
          ? portuguese
            ? 'Cruze símbolos iguais.'
            : 'Cross matching symbols.'
          : t('Cross the words at matching letters.'),
      )
      playSound('error')
    } else if (!samePlacement(target, board[index])) {
      onMove({ index, to: target, swap })
    } else {
      playSound('drop')
    }
  }

  const [picked, setPicked] = useState<{ board: Placement[]; index: number }>()
  const first = picked?.board === board ? picked.index : undefined

  function key(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (blocked || gesture.current || level.fixed.includes(index)) return
    if (e.key === 'Escape') setPicked(undefined)
    if (
      e.key.toLowerCase() === 's' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.repeat &&
      (level.voyage || allowSwapKey)
    ) {
      e.preventDefault()
      if (first === undefined) {
        setPicked({ board, index })
        onMessage(portuguese ? 'Use S na outra palavra para trocar.' : 'Press S on another word to swap.')
      } else {
        setPicked(undefined)
        if (first === index) return
        if (!swapTargets(level, board, first).includes(index))
          onMessage(portuguese ? 'Essas palavras não podem ser trocadas.' : 'Those words cannot trade places.')
        else onMove({ index: first, to: board[index], swap: index })
      }
      return
    }
    const delta = directions[e.key]
    if (delta) {
      e.preventDefault()
      if (e.shiftKey && !editing) {
        const p = board[index],
          to = { ...p, x: p.x + delta[0], y: p.y + delta[1] }
        if (shiftGroup(level, board, index, to)) onMove({ index, to, cluster: true })
        return
      }
      const to = nudge(level, board, index, ...delta)
      if (to) onMove({ index, to })
      else playSound('error')
    }
  }

  const tiles = board.map((p, i) => cells(level.words[i], p))
  const starPoints = design?.stars ?? level.stars
  const stars = starPoints && new Set(starPoints.map(keyOf))
  const paired = held && partner(level, held.index, board[held.index])
  const occupied =
    stars &&
    new Set(
      tiles.flatMap((word, i) =>
        i === held?.index || paired?.index === i || held?.cluster?.includes(i) ? [] : word.map(keyOf),
      ),
    )
  const movingCells = held?.cluster
    ? held.cluster.flatMap(j => tiles[j])
    : held
      ? [...tiles[held.index], ...(paired ? tiles[paired.index] : [])]
      : []
  const pair = level.linked ?? design?.linked
  const pivot = pair && tiles[pair[0]].find(p => tiles[pair[1]].some(c => sameCell(p, c)))
  const crossed = new Set(crossings.filter(p => !movingCells.some(q => sameCell(p, q))).map(keyOf))
  const glyph = (letter: string) => marks?.get(letter) ?? letter
  const guided =
    !!guide ||
    !!hint ||
    !!level.custom ||
    !!level.openWater ||
    !!level.stars ||
    (!level.voyage && (!!level.fog || !!level.linked))
  const exchange = hint?.swap !== undefined ? hint : null
  const outline = exchange ? null : (hint ?? guide?.outline)
  const otherHint = outline && partner(level, outline.index, outline.to)
  const guidance = !held && !outline ? guide : null
  // A turning or sliding word may cover its own destination with a
  // different letter. Only a stationary crossing can supply a preview glyph.
  const destination = outline && cells(level.words[outline.index], outline.to)
  const covered = destination && !held ? new Set(destination.map(keyOf)) : null

  return (
    <div
      ref={ref}
      data-parking={playRows(level) > 9 || undefined}
      style={level.fog ? ({ '--veil': 1 - crossings.length / (level.words.length - 1) } as CSSProperties) : undefined}
      className={
        'board-shell' +
        (level.fog || design?.fog ? ' mist' : '') +
        (won && !editing ? ' solved' : '') +
        (held ? ' dragging' : '')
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
              : t('9 by 9 word puzzle')
        }
        onPointerDown={start}
        onContextMenu={e => e.preventDefault()}>
        <Contour level={level} board={board} />
        {movingCells.map((_, i) => (
          <span key={i} aria-hidden="true" className="outline" />
        ))}
        {board.map((from, index) => {
          const word = level.words[index]
          const pinned = level.fixed.includes(index)
          const moving = held && (held.cluster?.includes(index) || held.index === index || paired?.index === index)
          const suggested = exchange
            ? exchange.index === index || exchange.swap === index
            : outline?.index === index || otherHint?.index === index
          const linked = level.linked?.includes(index)
          const other = linked && level.linked?.find(n => n !== index)
          const group = groups.find(g => g.includes(index))!
          const tone =
            !keepColors && !editing && !won && !moving && group.length > 1 && (!held || !group.includes(held.index))
              ? Math.min(...group)
              : moving && linked
                ? level.linked![0]
                : index
          const classes = [
            'word',
            colorClass(level, tone),
            from.vertical && 'vertical',
            pinned && 'fixed',
            first === index && 'exchangeable',
            moving && 'held',
            moving && held?.cluster && 'group-grab',
            held?.exchanges.includes(index) && 'exchangeable',
            !hint && guide?.index === index && 'guided',
            guidance?.whole && guidance.index === index && 'whole',
            suggested && !held && 'suggested',
          ]
          const ringLabel =
            level.rings
              ?.filter(r => r.index === index)
              .map(
                ({ at }) =>
                  (portuguese ? ', círculo na letra ' : ', ring on letter ') + (at + 1) + ' (' + word[at] + ')',
              )
              .join('') ?? ''
          const status = portuguese
            ? (typeof other === 'number' ? 'ligada a ' + level.words[other] + ', ' : '') +
              (pinned ? 'fixa, ' : '') +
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
              style={{ '--home': translate(from), '--length': word.length } as CSSProperties}
              data-word-index={index}
              data-word={word}
              aria-label={word + ringLabel + ', ' + status}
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
                    const hinge = pivot && (!editing || !held) && sameCell(pos, pivot)
                    const joint = hinge || (!moving && crossed.has(id))
                    const ring = level.rings?.some(r => r.index === index && r.at === i)
                    const star = !moving && stars?.has(id)
                    const focus =
                      guidance &&
                      !guidance.whole &&
                      ((guidance.index === index && sameCell(guidance.start, pos)) ||
                        (guidance.end && sameCell(guidance.end, pos)) ||
                        guidance.also?.some(p => sameCell(p, pos)))
                    return (
                      <span
                        key={i}
                        aria-hidden="true"
                        data-letter={i}
                        data-cell={id}
                        className={[
                          'tile',
                          ring && 'ring',
                          star && 'sky-letter',
                          joint && 'joined',
                          focus && 'focus-pair',
                          suggested && covered?.has(id) && 'vacating',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={at({ x: i, y: 0 })}>
                        <span className="face">
                          {glyph(word[i])}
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
              className={'anchor-marker ' + colorClass(level, index)}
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
        {otherHint && !held && (
          <button
            aria-label={t('Place linked pair')}
            onClick={() => onMove(otherHint)}
            className={'linked-preview' + (otherHint.to.vertical ? ' vertical' : '')}
            style={{ ...at(otherHint.to), '--length': level.words[otherHint.index].length } as CSSProperties}
          />
        )}
        {outline && (!held || held.index === outline.index) && (
          <button
            className={
              'suggestion ' +
              colorClass(level, outline.index) +
              (outline.to.vertical ? ' vertical' : '') +
              (held ? ' in-use' : '')
            }
            aria-label={
              portuguese
                ? 'Colocar ' + level.words[outline.index] + ' aqui'
                : 'Place ' + level.words[outline.index] + ' here'
            }
            onClick={() => onMove(outline)}
            style={{ ...at(outline.to), '--length': level.words[outline.index].length } as CSSProperties}>
            {destination?.map((p, i) => {
              const overlap = (j: number) => tiles[j].some(c => sameCell(c, p))
              const crossing = tiles.some((_, j) => j !== outline.index && j !== otherHint?.index && overlap(j))
              const behind = overlap(outline.index) || (otherHint && overlap(otherHint.index))
              const mode = crossing ? ' existing' : behind ? ' behind' : ''
              return (
                <span
                  key={i}
                  className={'ghost' + mode}
                  aria-hidden="true"
                  style={at({ x: p.x - outline.to.x, y: p.y - outline.to.y })}>
                  {!crossing && !(held && behind) ? glyph(level.words[outline.index][i]) : null}
                </span>
              )
            })}
          </button>
        )}
      </div>
      <span id="controls-info" className="sr-only">
        {t('Drag to move or use the arrow keys. Tap or press Enter to rotate.')}
        {level.stars?.map(p =>
          portuguese
            ? ` Estrela na linha ${p.y + 1}, coluna ${p.x + 1}${crossed.has(keyOf(p)) ? ', acesa' : ''}.`
            : ` Star at row ${p.y + 1}, column ${p.x + 1}${crossed.has(keyOf(p)) ? ', lit' : ''}.`,
        )}
      </span>
    </div>
  )
}
