import { StampArt } from './StampArt'
import { elapsed } from './time'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Languages,
  Star,
  Mail,
  Map as Atlas,
  RotateCw,
  Stamp,
} from 'lucide-react'
import { useState } from 'react'
import { Miniature } from '../LevelMenu'
import { type Progress, movesMade, nextPuzzle } from '../game/progress'
import {
  stops,
  targetMoves,
  ruleNames,
  topic,
  setting,
  seaNames,
  subjectNames,
  inPortuguese as pt,
  seaAt,
} from './index'
import { cardSize, cardsPerSea, distance, seas } from './route'
import { Riddle } from './Riddle'
import { Letter, letterTitle } from './Letter'
import { Seascape } from './Seascape'
import { riddles } from './riddles'
import { titles } from './titles'
import './voyage.css'

const name = pt ? 'Viagem' : 'Voyage'
const riddle = pt ? 'Enigma' : 'Riddle'
const chart = pt ? 'Mapa' : 'Map'
const nextLabel = pt ? 'Próxima fase' : 'Next puzzle'
const cardName = pt ? 'Postal' : 'Postcard'
const range = (size: number) => Array.from({ length: size }, (_, i) => i)
const cardFor = (id: number) => Math.floor(id / cardSize)
const stopsAt = (card: number) => range(cardSize).map(n => card * cardSize + n)
const collected = (progress: Progress, card: number) => stopsAt(card).filter(id => progress.solved.includes(id)).length

export function VoyageHeading({ progress }: { progress: Progress }) {
  const { current, solved } = progress
  return (
    <>
      <div className="chapter-track">
        {seaNames[seaAt(current)]} · {current + 1}/{distance}
        <span className="chapter-string" aria-hidden="true">
          {stopsAt(cardFor(current)).map(id => (
            <i key={id} data-complete={solved.includes(id) || undefined} data-current={current === id || undefined} />
          ))}
        </span>
      </div>
      <h1 className="story-title">{ruleNames[stops[current].rule]}</h1>
      {current >= 3 && (
        <div className="move-budget">
          <Star size={13} />
          {pt ? 'Jogadas' : 'Moves'} {movesMade(current, progress.games[current])} / {targetMoves(current)}
        </div>
      )}
    </>
  )
}

export function voyagePrompt(id: number) {
  const rule = stops[id].rule
  if (id === 0)
    return pt ? 'Arraste as palavras e cruze letras iguais.' : 'Drag words into the outline. Match the letters.'
  if (id === 1) return pt ? 'Toque numa palavra para girá-la.' : 'Tap a word to turn it.'
  if (rule === 'exchange')
    return pt ? 'Arraste uma palavra sobre outra para trocá-las.' : 'Drag one word onto another to swap them.'
  if (rule === 'tangle')
    return pt
      ? 'Várias palavras estão no lugar errado. Troque-as.'
      : 'Several words are out of place. Trade them around.'
  if (rule === 'islands')
    return pt ? 'As duas ilhas dividem as mesmas palavras.' : 'Both islands share one set of words.'
  if (rule === 'fog')
    return pt ? 'Encaixe uma palavra para revelar novos espaços.' : 'Fill a visible space to uncover the next ones.'
  if (rule === 'linked')
    return pt
      ? 'Mova ou gire uma palavra da dupla. A outra vai junto.'
      : 'The linked pair moves together. Drag or turn either word.'
  if (rule === 'stars')
    return pt
      ? 'Cruze as palavras nas estrelas e ligue todas elas.'
      : 'Cross letters on each star. Connect all the words.'
  if (id === 2)
    return pt ? 'A luz confirma o encaixe ao aproximar a palavra.' : 'Move near a space to see if the word fits.'
  return ''
}
type Actions = {
  progress: Progress
  onOpen: (id: number) => void
  stamp: (card: number) => void
  unseal: (sea: number) => void
}
function MailLink({ progress, sea, open }: { progress: Progress; sea: number; open: () => void }) {
  const earned = progress.stamps?.filter(n => Math.floor(n / cardsPerSea) === sea).length ?? 0
  if (earned < cardsPerSea)
    return (
      <p>
        {pt ? 'Selos para abrir a carta' : 'Stamps for the sealed letter'} · {earned} / {cardsPerSea}
      </p>
    )
  return (
    <button className="order-invite" onClick={open}>
      <Mail size={18} />
      {letterTitle(!!progress.openedMail?.includes(sea))}
      <ArrowRight size={16} />
    </button>
  )
}
export function VoyageMap({ progress, onOpen, stamp, unseal }: Actions) {
  const { solved, current, stamps = [] } = progress
  const [card, select] = useState(cardFor(current))
  const [puzzle, show] = useState(false)
  const [album, browse] = useState(false)
  const [letter, read] = useState(false)
  const minutes = Math.floor(elapsed() / 60000)
  const go = (n: number) => {
    select(n)
    show(false)
    read(false)
  }
  const sea = Math.floor(card / cardsPerSea)
  const start = sea * cardsPerSea
  const remaining = stopsAt(card).find(i => !solved.includes(i))
  const chosen = cardFor(current) === card && !solved.includes(current) ? current : remaining
  const count = collected(progress, card)
  const following = chosen === undefined ? nextPuzzle({ ...progress, current: (card + 1) * cardSize - 1 }) : undefined
  const title = pt
    ? 'Troque o tema ou o idioma sem perder seu progresso.'
    : 'Switch topic or language and keep your progress.'
  return (
    <div className="atlas" data-sea={sea}>
      <Seascape sea={sea} stop={card - start} />
      <a className="journal-toggle" href="?classic">
        <ArrowLeft />
        Wordtide
      </a>
      <button
        className="journal-toggle create-toggle"
        onClick={() => {
          browse(letter || !album)
          read(false)
          show(false)
        }}>
        {album && !letter ? <Atlas /> : <Stamp />}
        {album && !letter ? chart : pt ? 'Álbum' : 'Album'}
      </button>
      <div className="atlas-body">
        <header className="atlas-title">
          <button
            className="round"
            aria-label={pt ? 'Região anterior' : 'Previous region'}
            disabled={sea === 0}
            onClick={() => go(start - cardsPerSea)}>
            <ChevronLeft />
          </button>
          <div>
            <span className="eyebrow">
              {name} · {sea + 1} / {seas}
            </span>
            <h2 id="dialog-title">{seaNames[sea]}</h2>
          </div>
          <button
            className="round"
            aria-label={pt ? 'Próxima região' : 'Next region'}
            disabled={sea === seas - 1}
            onClick={() => go(start + cardsPerSea)}>
            <ChevronRight />
          </button>
        </header>
        <div className="voyage-totals">
          <span>
            <Compass size={16} />
            {solved.length} / {distance} {pt ? 'fases' : 'puzzles'}
          </span>
          <span>
            <Star size={15} />
            {progress.onTarget?.length ?? 0}
          </span>
          <span>
            <Stamp size={16} />
            {stamps.length} / {riddles.length} {pt ? 'selos' : 'stamps'}
          </span>
        </div>
        {letter ? (
          <Letter
            sea={sea}
            read={!!progress.openedMail?.includes(sea)}
            onRead={() => unseal(sea)}
            done={() => {
              read(false)
              browse(true)
              show(false)
            }}
            label={pt ? 'Álbum' : 'Album'}
          />
        ) : album ? (
          <div className="album">
            <p>
              {pt ? 'Tempo jogado' : 'Time on puzzles'} · {Math.floor(minutes / 60)}h {minutes % 60} min
            </p>
            <div className="stamps">
              {range(cardsPerSea).map(i => {
                const n = start + i
                const earned = stamps.includes(n)
                const unlocked = collected(progress, n) === cardSize
                const caption = earned ? riddles[n][pt ? 3 : 1] : unlocked ? riddle : collected(progress, n) + ' / 8'
                return (
                  <button
                    key={n}
                    aria-label={cardName + ' ' + (n + 1) + ' · ' + caption}
                    onClick={() => {
                      go(n)
                      browse(false)
                      show(unlocked)
                    }}>
                    {earned ? <StampArt card={n} /> : <span className="unearned">{unlocked ? <Mail /> : n + 1}</span>}
                    <small>{caption}</small>
                  </button>
                )
              })}
            </div>
            <MailLink progress={progress} sea={sea} open={() => read(true)} />
            <button className="primary" onClick={() => browse(false)}>
              <Atlas size={17} />
              {chart}
            </button>
          </div>
        ) : (
          <>
            <nav className="postmarks" aria-label={pt ? 'Postais' : 'Postcards'}>
              {range(cardsPerSea).map(i => {
                const n = start + i
                const hits = collected(progress, n)
                return (
                  <button
                    key={n}
                    aria-label={cardName + ' ' + (n + 1) + ' · ' + hits + '/8'}
                    aria-pressed={card === n}
                    data-ready={hits === 8}
                    onClick={() => go(n)}>
                    <span>{stamps.includes(n) ? <Stamp size={16} /> : n + 1}</span>
                  </button>
                )
              })}
            </nav>
            {puzzle ? (
              <>
                <Riddle card={card} onSolve={() => stamp(card)} done={() => show(false)} label={chart}>
                  <MailLink progress={progress} sea={sea} open={() => read(true)} />
                </Riddle>
                <button className="atlas-back" onClick={() => show(false)}>
                  <ArrowLeft size={15} />
                  {pt ? 'Voltar' : 'Back'}
                </button>
              </>
            ) : (
              <>
                <div className="postcard-caption">
                  <span>
                    {cardName} {card + 1} · {count}/8
                  </span>
                  {following && !following.finished ? (
                    <button onClick={() => onOpen(following.next)}>
                      {(pt ? 'Jogar fase ' : 'Play puzzle ') + (following.next + 1)}
                      <ArrowRight size={15} />
                    </button>
                  ) : (
                    <span>
                      {stamps.includes(card)
                        ? pt
                          ? 'Selo conquistado'
                          : 'Stamp collected'
                        : count === cardSize
                          ? pt
                            ? 'Enigma disponível'
                            : 'Riddle unlocked'
                          : pt
                            ? 'Enigma após 8 fases'
                            : 'Riddle after 8 solves'}
                    </span>
                  )}
                </div>
                <div className="map-stops">
                  {stopsAt(card).map(id => (
                    <button
                      key={id}
                      data-level={id}
                      aria-label={
                        id +
                        1 +
                        ' · ' +
                        ruleNames[stops[id].rule] +
                        (solved.includes(id) ? (pt ? ' · Resolvido' : ' · Solved') : '')
                      }
                      aria-current={id === chosen ? 'step' : undefined}
                      onClick={() => onOpen(id)}>
                      <Miniature id={id} />
                      <span>
                        {id + 1}
                        {progress.onTarget?.includes(id) ? (
                          <Star fill="#ffcf84" color="#ffcf84" size={13} />
                        ) : (
                          solved.includes(id) && <Check size={14} />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                {chosen !== undefined ? (
                  <button className="primary" onClick={() => onOpen(chosen)}>
                    {solved.length === 0 && chosen === 0
                      ? pt
                        ? 'Zarpar'
                        : 'Set sail'
                      : (pt ? 'Jogar fase ' : 'Play puzzle ') + (chosen + 1)}
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <button className="primary" onClick={() => show(true)}>
                    {stamps.includes(card)
                      ? pt
                        ? 'Repetir enigma'
                        : 'Replay riddle'
                      : pt
                        ? 'Abrir enigma'
                        : 'Open riddle'}
                    <Mail size={18} />
                  </button>
                )}
                <div className="log-settings">
                  <nav aria-label={pt ? 'Tema' : 'Topic'}>
                    {subjectNames.map((s, i) => (
                      <a key={s} href={setting(i, pt)} aria-current={i === topic ? 'true' : undefined}>
                        {s}
                      </a>
                    ))}
                  </nav>
                  <a className="switch-language" href={setting(topic, !pt)} lang={pt ? 'en' : 'pt-BR'}>
                    <Languages size={17} />
                    {pt ? 'English' : 'Português'}
                  </a>
                </div>
                <p className="atlas-detail">{title}</p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export function VoyageResult({ progress, onOpen, stamp, unseal, onMap }: Actions & { onMap: () => void }) {
  const { current, stamps = [] } = progress
  const card = cardFor(current)
  const count = collected(progress, card)
  const [playing, setPlaying] = useState(false)
  const [letter, read] = useState(false)
  const sea = seaAt(current)
  const moves = movesMade(current, progress.games[current])
  const target = targetMoves(current)
  const met = moves <= target
  const ready = count === 8 && !stamps.includes(card)
  const { next, finished } = nextPuzzle(progress)
  const regionComplete = progress.solved.filter(id => seaAt(id) === sea).length === cardsPerSea * cardSize
  const advance = () => (finished ? onMap() : onOpen(next))
  const proceed = finished ? chart : nextLabel
  const prize = riddles[card][pt ? 3 : 1]
  return (
    <div className="voyage-result">
      <span className="eyebrow">
        {name} · {progress.solved.length} / {distance}
      </span>
      <h2 id="dialog-title">
        {letter
          ? seaNames[sea]
          : playing
            ? riddle + ' ' + (card + 1)
            : finished
              ? pt
                ? 'Viagem completa'
                : 'Voyage complete'
              : regionComplete
                ? seaNames[sea]
                : titles[card][pt ? 1 : 0]}
      </h2>
      {letter ? (
        <Letter
          sea={sea}
          read={!!progress.openedMail?.includes(sea)}
          onRead={() => unseal(sea)}
          done={advance}
          label={proceed}
        />
      ) : playing ? (
        <Riddle card={card} onSolve={() => stamp(card)} done={advance} label={proceed}>
          <MailLink progress={progress} sea={sea} open={() => read(true)} />
        </Riddle>
      ) : (
        <>
          <div className="letter-route" aria-hidden="true">
            {stopsAt(card).map(id => (
              <span key={id} className={progress.solved.includes(id) ? 'arrived' : ''} data-current={id === current}>
                <Miniature id={id} />
              </span>
            ))}
          </div>
          <div className="result-budget" data-earned={met}>
            <Star size={16} />
            {met ? (pt ? 'Meta atingida' : 'Target met') : pt ? 'Meta opcional' : 'Optional target'} · {moves} /{' '}
            {target} {pt ? 'jogadas' : 'moves'}
          </div>
          <p aria-live="polite">
            {regionComplete && !finished && ready ? (
              pt ? (
                'Região completa! Um último enigma.'
              ) : (
                'Region complete! One last riddle.'
              )
            ) : ready ? (
              pt ? (
                'Postal completo! Um enigma espera por você.'
              ) : (
                'Postcard complete! A riddle awaits.'
              )
            ) : stamps.includes(card) ? (
              <>
                <StampArt card={card} />
                {prize}
              </>
            ) : (
              cardName + ' ' + (card + 1) + ' · ' + count + ' / 8'
            )}
          </p>
          <button className="primary" onClick={() => (ready ? setPlaying(true) : advance())}>
            {ready ? (
              <>
                {pt ? 'Abrir enigma' : 'Open riddle'}
                <Mail size={18} />
              </>
            ) : (
              <>
                {proceed}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </>
      )}
      <div className="end-options">
        {(!finished || ready) && (
          <button onClick={onMap}>
            <Atlas size={17} />
            {chart}
          </button>
        )}
        {!finished && ready ? (
          <button onClick={() => onOpen(next)}>
            {nextLabel}
            <ArrowRight size={17} />
          </button>
        ) : (
          !playing && (
            <button onClick={() => onOpen(current)}>
              <RotateCw size={17} />
              {pt ? 'Jogar de novo' : 'Replay'}
            </button>
          )
        )}
      </div>
    </div>
  )
}
