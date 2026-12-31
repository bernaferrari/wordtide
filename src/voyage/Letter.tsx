import { useState } from 'react'
import { ArrowRight, Check, Lightbulb, RefreshCw, X } from 'lucide-react'
import { playSound } from '../audio'
import { inPortuguese as pt } from './index'
import { orders } from './orders'
import { riddles } from './riddles'
import { StampArt } from './StampArt'

// The pictures on the stamps tell the same story in either language.
// Each one appears in the sentence in the order the player worked out.
const letters = [
  [
    'I found a footprint in the sand with a little gap where your crooked toe should be. The tide left a shell in it. I put it in my pocket.',
    'Achei uma pegada na areia com um espacinho onde devia estar o seu dedo torto. A maré deixou uma concha ali. Guardei no bolso.',
  ],
  [
    'By the stream, a snail had crossed the moss. I followed its silver trail until dark. Then a firefly took over.',
    'À beira do riacho, um caracol tinha atravessado o musgo. Segui o rastro prateado até escurecer. Daí um pirilampo me mostrou o caminho.',
  ],
  [
    'The train rattled over the bridge at six. By the station clock it was still five. I spent the extra hour watching you knead bread through the bakery window.',
    'O trem sacudiu na ponte às seis. Pelo relógio da estação ainda eram cinco. Passei a hora que sobrou na frente da padaria, vendo você sovar a massa pela janela.',
  ],
  [
    'The kite slipped behind a cloud. I searched the horizon with your telescope and saw a comet. Two little socks fluttered at the end of its tail.',
    'A pipa sumiu atrás de uma nuvem. Procurei no horizonte com seu telescópio e vi um cometa. Duas meias balançavam na ponta da cauda.',
  ],
  [
    'My compass spun. I lowered the sail. A whale carried me the rest of the way to the island. When I hauled up the anchor, a message was tied to it. “Come Sunday.”',
    'A bússola girou. Baixei a vela. Uma baleia me levou até a ilha. Quando puxei a âncora, havia uma mensagem amarrada nela. “Venha domingo.”',
  ],
  [
    'I set down my suitcase and rang the doorbell. My brother handed me an envelope. Inside was a photograph of us, taken tomorrow. For once we get to make the memory together.',
    'Larguei a mala e toquei a campainha. Meu irmão me entregou um envelope. Dentro, uma fotografia nossa, tirada amanhã. Dessa vez vamos construir a memória juntos.',
  ],
]

export const letterTitle = (read: boolean) =>
  pt ? (read ? 'Reler carta' : 'Carta lacrada') : read ? 'Read letter' : 'Sealed letter'

type Props = { sea: number; read: boolean; onRead: () => void; done: () => void; label: string }

export function Letter({ sea, read, onRead, done, label }: Props) {
  const { cards, answer, clues } = orders[sea]
  const [opened, reveal] = useState(read)
  const [row, arrange] = useState(read ? answer : cards)
  const [from, pick] = useState<number>()
  const [checking, check] = useState(false)
  function swap(i: number, j: number) {
    const next = row.slice()
    ;[next[i], next[j]] = [next[j], next[i]]
    arrange(next)
    pick(undefined)
    check(false)
    playSound('tap')
  }
  function hint() {
    const index = row.findIndex((n, i) => n !== answer[i])
    if (index >= 0) swap(index, row.indexOf(answer[index]))
    else submit()
  }
  function submit() {
    pick(undefined)
    if (clues.every(c => c.test(row))) {
      playSound('win')
      reveal(true)
      onRead()
    } else {
      playSound('hint')
      check(true)
    }
  }
  return (
    <section className="stamp-order">
      <h3>
        {pt ? 'Carta' : 'Letter'} {sea + 1} / {orders.length}
      </h3>
      {!opened && <p>{pt ? 'Toque em dois selos para trocá-los de lugar.' : 'Tap two stamps to trade places.'}</p>}
      <div className="order-strip">
        {row.map((card, i) => {
          const name = riddles[card][pt ? 3 : 1]
          return (
            <button
              key={i}
              aria-label={i + 1 + ' · ' + name}
              aria-pressed={from === i}
              disabled={opened}
              onClick={() => {
                if (from === undefined) pick(i)
                else swap(from, i)
              }}>
              <StampArt card={card} />
              <small>{name}</small>
            </button>
          )
        })}
      </div>
      {opened ? (
        <p className="letter-sheet-text" role="status">
          {letters[sea][pt ? 1 : 0]}
        </p>
      ) : (
        <ul aria-live="polite">
          {clues.map(clue => {
            const good = checking ? clue.test(row) : undefined
            return (
              <li key={clue.en} data-good={good}>
                {good === undefined ? (
                  <i />
                ) : good ? (
                  <Check aria-label={pt ? 'Certo' : 'Correct'} />
                ) : (
                  <X aria-label={pt ? 'Rever' : 'Recheck'} />
                )}
                {pt ? clue.pt : clue.en}
              </li>
            )
          })}
        </ul>
      )}
      <button className="primary" onClick={opened ? done : submit}>
        {opened ? label : pt ? 'Conferir ordem' : 'Check order'}
        <ArrowRight size={17} />
      </button>
      {opened ? (
        <button
          className="atlas-back"
          onClick={() => {
            reveal(false)
            arrange(cards)
            check(false)
          }}>
          <RefreshCw size={15} />
          {pt ? 'Jogar de novo' : 'Replay'}
        </button>
      ) : (
        <button className="atlas-back" onClick={hint}>
          <Lightbulb size={16} />
          {pt ? 'Dica' : 'Hint'}
        </button>
      )}
    </section>
  )
}
