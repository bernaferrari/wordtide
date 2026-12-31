import { StampArt } from './StampArt'
import { useEffect, useState } from 'react'
import { ArrowRight, Check, Delete, Lightbulb, RotateCcw } from 'lucide-react'
import { playSound } from '../audio'
import { riddles } from './riddles'
import { inPortuguese as pt } from './index'
import type { ReactNode } from 'react'

// Always shuffle the same letters for a postcard, including after reload.
function scramble(answer: string) {
  const tiles = [...answer]
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = (answer.charCodeAt(i) + i * 11) % i
    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
  }
  if (tiles.join('') === answer) tiles.push(tiles.shift()!)
  return tiles
}
const plain = (s: string) => s.toUpperCase().normalize('NFD').replace(/\p{M}/gu, '')
export function Riddle({
  card,
  onSolve,
  done,
  label,
  children,
}: {
  card: number
  onSolve: () => void
  done: () => void
  label: string
  children?: ReactNode
}) {
  const row = riddles[card]
  const [clue, answer] = pt ? [row[2], row[3]] : [row[0], row[1]]
  const tiles = scramble(answer)
  const [selected, choose] = useState<number[]>([])
  const guess = selected.map(i => tiles[i]).join('')
  const solved = guess === answer
  function tap(i: number) {
    if (solved || selected.includes(i)) return
    choose([...selected, i])
    if (guess + tiles[i] === answer) {
      playSound('win')
      onSolve()
    } else playSound('tap')
  }
  function hint() {
    let i = 0
    while (guess[i] === answer[i] && i < answer.length) i++
    const prefix = selected.slice(0, i)
    const next = tiles.findIndex((l, index) => l === answer[i] && !prefix.includes(index))
    if (next < 0) return
    choose([...prefix, next])
    if (i + 1 === answer.length) {
      onSolve()
      playSound('win')
    } else playSound('hint')
  }
  useEffect(() => {
    function type(e: KeyboardEvent) {
      if (solved || e.altKey || e.metaKey || e.ctrlKey || e.repeat || document.querySelector('dialog.share[open]'))
        return
      if (e.key === 'Backspace') {
        e.preventDefault()
        choose(selected.slice(0, -1))
        return
      }
      if (!/^\p{L}$/u.test(e.key)) return
      const wanted = answer[selected.length]
      const i = tiles.findIndex(
        (c, j) =>
          !selected.includes(j) &&
          (wanted && plain(wanted) === plain(e.key) ? c === wanted : plain(c) === plain(e.key)),
      )
      if (i >= 0) {
        e.preventDefault()
        tap(i)
      }
    }
    window.addEventListener('keydown', type)
    return () => window.removeEventListener('keydown', type)
  })
  return (
    <div className="riddle">
      <p className="riddle-clue">{clue}</p>
      <div className="guess" data-won={solved} aria-live="polite" aria-label={guess}>
        {tiles.map((_, i) => (
          <span key={i}>{guess[i]}</span>
        ))}
      </div>
      {solved ? (
        <>
          <StampArt card={card} />
          <p className="stamped" role="status">
            <Check size={17} />
            {pt ? 'Selo conquistado' : 'Stamp collected'}
          </p>
          {children}
          <button className="primary" onClick={done}>
            {label}
            <ArrowRight size={18} />
          </button>
        </>
      ) : (
        <>
          <div className="bank">
            {tiles.map((c, i) => (
              <button key={i} disabled={selected.includes(i)} onClick={() => tap(i)}>
                {c}
              </button>
            ))}
          </div>
          <p role="status">
            {selected.length === answer.length
              ? pt
                ? 'Tente outra ordem.'
                : 'Try another order.'
              : pt
                ? 'Toque nas letras para responder.'
                : 'Tap the letters to spell your answer.'}
          </p>
          <div className="riddle-tools">
            <button disabled={!selected.length} onClick={() => choose([])}>
              <RotateCcw size={17} />
              {pt ? 'Limpar' : 'Clear'}
            </button>
            <button disabled={!selected.length} onClick={() => choose(selected.slice(0, -1))}>
              <Delete size={19} />
              {pt ? 'Apagar' : 'Delete'}
            </button>
            <button onClick={hint}>
              <Lightbulb size={18} />
              {pt ? 'Dica' : 'Hint'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
