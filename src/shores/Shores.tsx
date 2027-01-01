import { printBoard } from '../gallery/poster'
import { GalleryLinks } from '../gallery/Gallery'
import { Miniature } from '../LevelMenu'
import { Rewind } from '../Rewind'
import { EchoBoard } from './EchoBoard'
import { echo, eco, mirror, espelho } from './echoStory'
import { echoHint, echoMove, inspectEcho, readBack } from './echo'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  ArrowLeftRight,
  BookOpen,
  CaseUpper,
  Check,
  ChevronRight,
  CircleHelp,
  Feather,
  Download,
  Lightbulb,
  Palette,
  RotateCcw,
  Shapes,
  AudioLines,
  MoonStar,
  Telescope,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Refraction } from '../Refraction'
import { Board } from '../Board'
import { Dialog } from '../Dialogs'
import { initAudio, playSound, setAudio } from '../audio'
import { colorClass } from '../game/tones'
import { analyze, cells, filled, samePlacement, swapped } from '../game/rules'
import { explainFit, guideMove } from '../game/guide'
import { applyMove, type Move } from '../game/movement'
import { getHint } from '../game/hints'
import { useSize } from '../still/useSize'
import { brothers, irmaos, fromBook } from './stories'
import { light, luz } from './light'
import { six, seis, sixHint } from './six'
import { Constellation, symbolsFor } from './Marks'
import type { Placement } from '../game/types'
import { compile, seated } from './compile'
import { Landscape } from './Landscape'
import { labels } from './copy'
import { load, preferences, remember, themes, type Game } from './save'
import './shores.css'

const params = new URLSearchParams(location.search)
const pt = params.has('shores') && params.get('lang') === 'pt'
const volume = params.get('shores')
const bible = volume === 'genesis'
const lanterns = volume === 'light'
const orchard = volume === 'six'
const t = labels(pt)
const address = (id: string, br = pt) => '?shores' + (id ? '=' + id : '') + (br ? '&lang=pt' : '')
const stories = [
  { route: '', title: t.brothers, open: () => (pt ? irmaos : brothers) },
  { route: 'echo', title: pt ? eco.title : echo.title, open: () => (pt ? eco : echo) },
  { route: 'mirror', title: pt ? espelho.title : mirror.title, open: () => (pt ? espelho : mirror) },
  { route: 'six', title: t.six, open: () => (pt ? seis : six) },
  { route: 'light', title: t.light, open: () => (pt ? luz : light) },
  { route: 'genesis', title: t.bible, open: () => fromBook(pt ? 'genesis-pt' : 'genesis') },
]
const current = stories.find(story => story.route === volume) ?? stories[0]
const book = current.open()
const key = 'wordtide.shores.' + book.id + '.' + book.language + '.1'
type Menu = 'stories' | 'themes' | 'pages' | 'help' | 'read'
const sameBoard = (a: Placement[], b: Placement[]) => a.every((p, i) => samePlacement(p, b[i]))

export function Shores() {
  const puzzles = useMemo(() => compile(book), [])
  const [save, setSave] = useState(() => load(key, puzzles))
  const [prefs, setPrefs] = useState(preferences)
  const [pictures, setPictures] = useState(false)
  const [menu, setMenu] = useState<Menu | undefined>(location.hash === '#book' ? 'stories' : undefined)
  const more = pt ? 'Mais histórias' : 'More stories'
  const [hint, setHint] = useState<Move | null>(null)
  const [notice, setNotice] = useState('')
  const stage = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const { width, height } = useSize(stage)
  const { index, games } = save
  const game = games[index]
  const puzzle = puzzles[index]
  const { board, history } = game
  const level = puzzle.level
  const rack = puzzle.echo
  const state = rack && inspectEcho(rack, board)
  const { won, crossings, lit } = state ? { won: state.won, crossings: [], lit: [] } : analyze(level, board)
  const symbols = lanterns && pictures && !won
  const marks = useMemo(() => (symbols ? symbolsFor(level) : undefined), [level, symbols])
  const reflected = won && rack && puzzle.back && game.read === puzzle.back ? readBack(rack, board) : null
  const words = reflected ? [...reflected.rack.sources, ...reflected.rack.goals] : level.words
  const title = level.title
  const other = !!puzzle.alternate && samePlacement(board[0], level.solution[1])
  const reading = reflected ? puzzle.back! : other ? puzzle.alternate! : level.line
  const initial = board.every((p, i) => samePlacement(p, puzzle.level.start[i]))
  const progress = (positions: typeof board) =>
    rack
      ? inspectEcho(rack, positions).docks.filter(d => d >= 0).length
      : level.stars
        ? analyze(level, positions).lit.length
        : positions.reduce((sum, _, i) => sum + Number(seated(puzzle.level, positions, i)), 0) +
          analyze(puzzle.level, positions).crossings.length
  const start = progress(puzzle.level.start)
  const full = progress(puzzle.level.solution)
  const fraction = won ? 1 : Math.max(0, Math.min(0.92, (progress(board) - start) / Math.max(1, full - start)))
  function openingGuide() {
    if (won || hint || !initial || index >= 2) return null
    if (orchard || rack) return null
    if (!lanterns) return guideMove(level, board)
    if (index !== 0) return null
    const ring = level.rings?.[0]
    if (!ring) return null
    const { index: i, at: k } = ring
    return {
      index: i,
      start: cells(level.words[i], board[i])[k],
      end: cells(level.words[i], level.solution[i])[k],
      text: symbols ? t.symbolIntro : t.lessons[0],
    }
  }
  const guided = openingGuide()
  const last = index === puzzles.length - 1
  const all = games.every(g => g.read)
  const action = puzzle.back ? (pt ? 'Eco' : 'Echo') : last ? (all ? t.end : t.menu) : t.next
  const instruction = rack
    ? book.pages[index].lesson!
    : orchard
      ? t.scenes[index]
      : lanterns
        ? symbols && !index
          ? t.symbolIntro
          : t.lessons[index]
        : bible
          ? t.general
          : t.note(
              puzzle.rule,
              level.linked?.map(i => level.words[i]),
            )
  function cue() {
    if (notice) return notice
    if (rack && state) {
      if (hint) {
        const { index: i, to, swap } = hint
        if (swap !== undefined) return t.trade(words[i], words[swap])
        if (i < rack.sources.length) return t.slide(words[i], to.y < board[i].y)
        if (state.docks.every(d => d >= 0)) return t.trade(state.echoes[0], state.echoes[1])
        return t.dock(state.echoes[i - rack.sources.length], to.vertical)
      }
      if (initial) return instruction
      if (state.ready) {
        if (state.echoes.length === 1) return t.readyOne
        return state.docks.every(d => d >= 0) ? t.exchangeEcho : t.ready
      }
      const mismatch = state.docks.findIndex((d, j) => d >= 0 && state.echoes[j] !== rack.goals[d])
      if (mismatch !== -1) {
        const word = state.echoes[mismatch]
        const other = rack.goals.indexOf(word)
        return other < 0 ? t.adjust(word, rack.goals[state.docks[mismatch]]) : t.dock(word, rack.slots[other].vertical)
      }
      if (index === 0) return t.adjust(state.echoes[0], rack.goals[0])
      return instruction
    }
    if (hint) {
      if (hint.swap !== undefined) return t.trade(words[hint.index], words[hint.swap])
      if (symbols || level.stars) return t.preview
      if (orchard || lanterns) {
        const fits = level.solution.some(p => samePlacement(p, hint.to))
        return fits ? explainFit(level, board, hint) : t.setAside(words[hint.index])
      }
      return level.words[hint.index]
    }
    if (initial) return guided?.text ?? instruction
    if (level.stars) return t.remaining(level.stars.length - lit.length)
    if (!filled(level, board, crossings)) {
      return board.every((_, i) => seated(level, board, i)) ? t.shift : t.empty
    }
    return index === 0 && !orchard ? t.turn : ''
  }
  const canSwap = won && !!puzzle.alternate
  const clamped = height < 540 && width > height
  const night = lanterns ? !!level.stars : puzzle.rule === 'twilight' && won && !other
  const gridSize = Math.max(
    120,
    Math.min(
      width * (clamped ? 0.51 : 0.927),
      ((height - (clamped ? 12 : height < 660 ? 186 : 239)) * 9) / (rack ? 12 : 11),
      608,
    ),
  )
  useEffect(() => {
    if (location.hash === '#book') window.history.replaceState(null, '', location.href.split('#')[0])
  }, [])
  useEffect(() => remember(key, save), [save])
  useEffect(() => {
    setAudio(!prefs.muted)
    remember('wordtide.shores.options', prefs)
  }, [prefs])
  useEffect(() => {
    document.documentElement.lang = book.language
    document.title = title + ' · ' + book.title + ' · Wordtide'
  }, [title])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2500)
    return () => window.clearTimeout(timer)
  }, [notice])
  function clear() {
    setHint(null)
    setNotice('')
  }
  function update(fresh: Game) {
    setSave({ ...save, games: games.map((v, i) => (i === index ? fresh : v)) })
    clear()
  }
  function go(to: number) {
    setSave({ ...save, index: to })
    setMenu(undefined)
    clear()
    playSound('next')
  }
  function next() {
    if (puzzle.back) {
      location.assign(address('echo'))
      return
    }
    if (last) setMenu(all ? 'read' : 'pages')
    else go(index + 1)
  }
  function move(m: Move) {
    if (won && !(canSwap && m.swap !== undefined && m.index + m.swap === 1)) return
    const after = rack ? echoMove(rack, board, m) : applyMove(level, board, m)
    if (!after) return
    const nextEcho = rack && inspectEcho(rack, after)
    const result = nextEcho ? { won: nextEcho.won, crossings: [] } : analyze(level, after)
    const line = puzzle.alternate && samePlacement(after[0], level.solution[1]) ? puzzle.alternate : level.line
    const read = result.won ? line : game.read
    let skies = game.skies
    if (result.won && level.stars && !skies?.some(b => sameBoard(b, after))) skies = [...(skies ?? []), after]
    update({ board: after, history: [...history.slice(-59), board], read, skies })
    playSound(
      result.won
        ? won
          ? 'page'
          : 'win'
        : (nextEcho?.ready && !state?.ready) || result.crossings.length > crossings.length
          ? 'match'
          : m.to.vertical !== board[m.index].vertical
            ? 'rotate'
            : 'drop',
    )
    if (result.won && !won && document.activeElement?.matches(':focus-visible'))
      requestAnimationFrame(() => nextButton.current?.focus({ preventScroll: true }))
  }
  const [rewind, setRewind] = useState(0)
  function seek(steps: number) {
    if (!history.at(-steps)) return
    update({ ...game, board: history.at(-steps)!, history: history.slice(0, -steps) })
    playSound('undo')
  }
  function undo() {
    if (hint) {
      clear()
      return
    }
    const previous = history.at(-1)
    if (!previous) return
    update({ ...game, board: previous, history: history.slice(0, -1) })
    playSound('undo')
  }
  function reset() {
    update({ ...game, board: puzzle.level.start, history: [] })
    playSound('reset')
  }
  function showHint() {
    if (won) return
    if (hint) {
      move(hint)
      return
    }
    setNotice('')
    setHint(rack ? echoHint(rack, board) : orchard ? sixHint(level, board) : getHint(level, board, game.skies))
    playSound('hint')
  }
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (menu || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      initAudio()
      if (e.key === 'Escape') clear()
      if (e.key.toLowerCase() === 'z') undo()
      if (e.key.toLowerCase() === 'h') showHint()
      if (e.key === '?') setMenu('help')
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })
  function flip() {
    if (swapped(level, board, 0, 1)) move({ index: 0, to: board[1], swap: 1 })
  }
  function collection() {
    if (!game.skies?.length) return null
    return (
      <>
        <p className="sh-caption">{t.skies}</p>
        <div className="sh-collection">
          {game.skies.map((b, i) => (
            <button
              key={i}
              aria-label={t.sky + ' ' + (i + 1)}
              aria-pressed={sameBoard(b, board)}
              onClick={() => {
                if (!sameBoard(b, board)) update({ ...game, board: b, history: [...history.slice(-59), board] })
                setMenu(undefined)
              }}>
              <Constellation level={level} board={b} />
            </button>
          ))}
        </div>
        {won && last && (
          <button
            className="sh-read"
            onClick={() => {
              reset()
              setMenu(undefined)
            }}>
            <RotateCcw size={16} />
            {t.another}
          </button>
        )}
      </>
    )
  }
  const style = { '--grid': gridSize + 'px', '--cell': gridSize / 9 + 'px', '--rise': fraction } as CSSProperties
  return (
    <main
      ref={stage}
      style={style}
      data-scene={puzzle.rule}
      data-theme={prefs.theme}
      data-night={night || undefined}
      className={'shores' + (won ? ' sh-won' : '') + (prefs.still ? ' sh-still' : '') + (clamped ? ' sh-side' : '')}
      onPointerDownCapture={initAudio}>
      {prefs.theme === 'prism' ? (
        <div className={'art' + (prefs.still ? ' still' : '')} aria-hidden="true">
          <Refraction theme={night ? 5 : 0} stage={index % 8} still={prefs.still} obscured={!!menu} />
        </div>
      ) : prefs.theme === 'ink' ? (
        <div className="sh-ink" aria-hidden="true">
          <i />
          <i />
        </div>
      ) : (
        <Landscape
          width={width}
          height={height}
          rule={puzzle.rule}
          progress={fraction}
          other={other}
          theme={prefs.theme}
          complete={last && won && !bible}
        />
      )}
      <header className="sh-head">
        <div>
          <button className="sh-book" aria-label={t.menu} onClick={() => setMenu('pages')}>
            <BookOpen size={21} />
            <span>{book.title}</span>
          </button>
          <button aria-label={t.theme} title={t.theme} onClick={() => setMenu('themes')}>
            <Palette />
          </button>
        </div>
        <div>
          {won && !bible && (
            <button
              aria-label={pt ? 'Salvar pôster' : 'Save poster'}
              onClick={() => {
                const solved = reflected?.positions ?? board
                const echoes = reflected?.rack ?? rack
                if (!echoes) return printBoard(title, reading, words, solved)
                const live = inspectEcho(echoes, solved)
                const anchor = echoes.anchor
                printBoard(
                  title,
                  reading,
                  [...echoes.sources, ...live.echoes, ...(anchor ? [anchor.word] : [])],
                  [...solved, ...(anchor ? [anchor.at] : [])],
                )
              }}>
              <Download />
            </button>
          )}
          <button
            aria-label={prefs.muted ? t.sound : t.mute}
            onClick={() => {
              setPrefs({ ...prefs, muted: !prefs.muted })
              if (prefs.muted) {
                setAudio(true)
                initAudio()
              }
            }}>
            {prefs.muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button aria-label={t.how} onClick={() => setMenu('help')}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <section className="sh-heading">
        <button
          aria-label={t.chapter + ' ' + (index + 1) + ' / ' + games.length}
          onClick={() => setMenu('pages')}
          className="sh-progress">
          {games.map((g, i) => (
            <i key={i} data-current={i === index || undefined} data-read={!!g.read || undefined} />
          ))}
        </button>
        <h1 key={index}>{title}</h1>
      </section>
      <div className={'sh-board' + (level.stars ? ' is-open' : rack ? ' sh-echo' : '')} key={index}>
        {rack ? (
          <EchoBoard
            echo={reflected?.rack ?? rack}
            board={rewind ? (history.at(-rewind) ?? board) : (reflected?.positions ?? board)}
            hint={hint}
            pt={pt}
            blocked={!!rewind || !!menu || won}
            onMove={move}
            clear={clear}
          />
        ) : (
          <Board
            ref={grid}
            board={rewind ? (history.at(-rewind) ?? board) : board}
            level={level}
            guide={guided}
            marks={marks}
            allowSwapKey={lanterns || orchard}
            keepColors={orchard}
            hint={hint}
            blocked={!!rewind || !!menu || (won && !canSwap)}
            editing={canSwap}
            onBoardPress={clear}
            onMessage={setNotice}
            onMove={move}
          />
        )}
      </div>
      <footer className="sh-foot">
        {won ? (
          <div className="sh-result">
            <p key={reading} aria-live="polite">
              {reading.split(/(\p{L}+)/u).map((text, i) => {
                const k = words.indexOf(text.toLocaleUpperCase(book.language))
                return k < 0 ? (
                  text
                ) : (
                  <em className={colorClass(level, k)} key={i}>
                    {text}
                  </em>
                )
              })}
              {puzzle.reference && (
                <small>
                  {puzzle.reference} · {pt ? 'NAA' : 'CSB'}
                </small>
              )}
            </p>
            <div className="sh-buttons">
              <button aria-label={last && level.stars ? t.another : t.again} onClick={reset}>
                <RotateCcw />
              </button>
              {level.stars && (
                <button className="sh-swap" aria-label={t.skies} onClick={() => setMenu('pages')}>
                  <Telescope />
                  {game.skies?.length}
                </button>
              )}
              {puzzle.back && (
                <button
                  className="sh-swap"
                  aria-pressed={!!reflected}
                  onClick={() => {
                    update({ ...game, read: reflected ? level.line : puzzle.back })
                    playSound('page')
                  }}>
                  <ArrowLeftRight />
                  {pt ? 'Inverter' : 'Read back'}
                </button>
              )}
              {canSwap && (
                <button onClick={flip} className="sh-swap" aria-label={t.alternate(level.words[0], level.words[1])}>
                  <ArrowLeftRight />
                  {t.swap}
                </button>
              )}
              <button ref={nextButton} className="sh-next" onClick={next}>
                {action}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="sh-note" aria-live="polite">
              {cue()}
            </p>
            <div className="sh-buttons">
              <Rewind
                label={t.undo}
                count={hint ? 0 : history.length}
                pt={pt}
                onSeek={seek}
                preview={setRewind}
                onUndo={undo}
                disabled={!history.length && !hint}>
                <Undo2 />
              </Rewind>
              <button aria-label={t.reset} title={t.reset} disabled={initial && !hint} onClick={reset}>
                <RotateCcw />
              </button>
              <button
                className={hint ? 'sh-next' : ''}
                aria-label={hint ? t.place : t.hint}
                title={hint ? t.place : t.hint}
                onClick={showHint}>
                {hint ? (
                  <>
                    {t.place}
                    <Check size={18} />
                  </>
                ) : (
                  <Lightbulb />
                )}
              </button>
            </div>
          </>
        )}
      </footer>
      {menu && (
        <Dialog ref={dialog} kind="sh-menu" onClose={() => setMenu(undefined)}>
          <h2 id="dialog-title">
            {menu === 'themes' ? t.theme : menu === 'help' ? t.how : menu === 'stories' ? more : book.title}
          </h2>
          {menu === 'themes' ? (
            <div className="sh-list sh-themes">
              {themes.map(theme => (
                <button
                  key={theme}
                  aria-pressed={theme === prefs.theme}
                  onClick={() => {
                    setPrefs({ ...prefs, theme })
                    setMenu(undefined)
                  }}>
                  <i data-swatch={theme} aria-hidden="true" />
                  {t[theme]}
                  {theme === prefs.theme && <Check aria-hidden="true" />}
                </button>
              ))}
              {lanterns && !won && (
                <button
                  onClick={() => {
                    setPictures(!pictures)
                    setMenu(undefined)
                  }}>
                  {symbols ? <CaseUpper /> : <Shapes />}
                  {symbols ? t.letters : t.symbols}
                </button>
              )}
            </div>
          ) : menu === 'help' ? (
            <>
              <p>{rack ? t.echoHelp : lanterns ? t.lightHelp : t.help}</p>
              <p>{instruction}</p>
              {(lanterns || orchard) && <p>{t.lightKeys}</p>}
              <p>{rack ? t.echoKeys : t.keys}</p>
              <p>
                {pt
                  ? 'Segure Desfazer e deslize para a esquerda para voltar várias jogadas.'
                  : 'Hold Undo and slide left to rewind several moves.'}{' '}
                {!rack &&
                  (pt
                    ? 'Segure uma palavra para mover todas as palavras ligadas sem âncoras.'
                    : 'Hold a word to drag its whole connected group, unless anchored. Use Shift and the arrow keys on a keyboard.')}
              </p>
              <div className="sh-links">
                <button onClick={() => setPrefs({ ...prefs, still: !prefs.still })}>
                  {t.motion}
                  <b>{prefs.still ? t.off : t.on}</b>
                </button>
                <button onClick={() => setMenu('themes')}>
                  {t.theme}
                  <b>{t[prefs.theme]}</b>
                </button>
              </div>
              <button className="sh-next" onClick={() => setMenu(undefined)}>
                {t.go}
                <ArrowRight size={17} />
              </button>
            </>
          ) : menu === 'stories' ? (
            <>
              <div className="sh-stories">
                <GalleryLinks pt={pt} />
              </div>
              <div className="sh-stories">
                {stories.map(story => (
                  <a key={story.route} href={address(story.route)}>
                    {story.title}
                  </a>
                ))}
                <a href="?classic">{t.classic}</a>
                <a href={pt ? '?voyage&lang=pt' : '?voyage'}>{pt ? 'Viagem' : 'Voyage'}</a>
              </div>
              <div className="sh-links">
                <a href={address(current.route, !pt)} lang={pt ? 'en' : 'pt-BR'}>
                  {pt ? 'English' : 'Português'}
                  <ArrowLeftRight />
                </a>
                <a href="?classic&create">
                  {pt ? 'Criar em inglês' : 'Send a puzzle'}
                  <Feather />
                </a>
              </div>
            </>
          ) : menu === 'pages' ? (
            <>
              {collection()}
              <div className="sh-list sh-puzzles">
                {puzzles.map(({ level }, i) => (
                  <button key={i} onClick={() => go(i)} aria-current={i === index ? 'page' : undefined}>
                    <Miniature level={level} id={i} />
                    <small>{String(i + 1).padStart(2, '0')}</small>
                    {level.title}
                    {games[i].read ? <Check aria-label={t.done} /> : <ChevronRight />}
                  </button>
                ))}
              </div>
              {games.some(g => g.read) && (
                <button className="sh-read" onClick={() => setMenu('read')}>
                  <Feather />
                  {t.readAll}
                </button>
              )}
              <button className="sh-more" onClick={() => setMenu('stories')}>
                <BookOpen /> {more} <ChevronRight />
              </button>
            </>
          ) : (
            <>
              <article>
                {games.map(
                  (g, i) =>
                    g.read && (
                      <p key={i}>
                        {g.read}
                        {puzzles[i].reference && <small>{puzzles[i].reference}</small>}
                      </p>
                    ),
                )}
              </article>
              {collection()}
              {!bible && all && (
                <div className="sh-volumes">
                  {book.id === 'brothers' && !pt && (
                    <a href="?curiosities">
                      <BookOpen />
                      Continue to Curiosities
                      <ArrowRight />
                    </a>
                  )}
                  {book.id === 'brothers' && (
                    <a href={pt ? '?curiosities&lang=pt' : '?curiosities=1&night'}>
                      {pt ? <BookOpen /> : <MoonStar />}
                      {pt ? 'Curiosidades' : 'Night prints'}
                      <ArrowRight />
                    </a>
                  )}
                  <a href={address(lanterns ? 'six' : volume === 'echo' ? 'mirror' : 'echo')}>
                    {lanterns ? <BookOpen /> : volume === 'echo' ? <ArrowLeftRight /> : <AudioLines />}
                    {lanterns
                      ? t.six
                      : volume === 'echo'
                        ? pt
                          ? espelho.title
                          : mirror.title
                        : pt
                          ? eco.title
                          : echo.title}
                    <ArrowRight />
                  </a>
                </div>
              )}
              <button className="sh-next" onClick={() => setMenu('pages')}>
                {t.menu}
                <BookOpen size={18} />
              </button>
            </>
          )}
        </Dialog>
      )}
    </main>
  )
}
