import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Play,
  Plus,
  Bookmark,
  Shuffle,
  Trash2,
  Undo2,
  Upload,
  ChevronDown,
} from 'lucide-react'
import { Letter } from './Letter'
import { Miniature } from './LevelMenu'
import { Board } from './Board'
import { SharePuzzle, canLink } from './SharePuzzle'
import { arrange, choices, draftFor, makePuzzle, modes, readDraft, type Draft } from './game/composer'
import { applyMove } from './game/movement'
import { playSound } from './audio'
import type { Level, Placement } from './game/types'

type Saved = Draft & { id: string }
const key = 'letterdrift.puzzles.1'
function load() {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(items))
      return items.flatMap((row): Saved[] => {
        const d = readDraft(row)
        return d && typeof row.id === 'string' ? [{ ...d, id: row.id }] : []
      })
  } catch {
    /* Storage can be unavailable in private windows. */
  }
  return []
}

function download(draft: Draft) {
  const data = JSON.stringify({ ...draft, id: undefined })
  const a = document.createElement('a')
  a.download = (draft.title.trim().replace(/[^a-z\d -]/gi, '') || 'My puzzle') + '.wordtide'
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

const blank = draftFor('')
const sample = draftFor('Stars shine over the sea.')
const label = (d: Draft) =>
  d.title.trim() ||
  d.words
    .slice(0, 2)
    .map(w => w[0] + w.slice(1).toLowerCase())
    .join(' & ')
export function Studio({
  draft = blank,
  onChange,
  onPlay,
}: {
  draft?: Draft
  onChange: (d: Draft) => void
  onPlay: (level: Level) => void
}) {
  const [composing, setComposing] = useState(
    !draft.id && !draft.title && draft.mode === 'Classic' && !draft.words.length,
  )
  const [saved, setSaved] = useState(load)
  const [library, setLibrary] = useState(false)
  const [deleting, setDeleting] = useState('')
  const [notice, setNotice] = useState('')
  const [past, setPast] = useState<Placement[][]>([])
  const area = useRef<HTMLDivElement>(null)
  const importer = useRef<HTMLInputElement>(null)
  const { words, line, solution } = draft
  const puzzle = useMemo(() => makePuzzle(draft), [draft])
  const hasPieces = words.length >= 2
  const ready = typeof puzzle !== 'string'
  const savedVersion = saved.find(d => d.id === draft.id)
  const unchanged =
    savedVersion &&
    savedVersion.title === draft.title &&
    savedVersion.line === draft.line &&
    savedVersion.mode === draft.mode &&
    savedVersion.words.join() === words.join() &&
    JSON.stringify(savedVersion.solution) === JSON.stringify(solution)
  const options = choices(line)
  function change(d: Draft, history: Placement[][] = []) {
    setNotice('')
    setPast(history)
    setDeleting('')
    onChange(d)
  }
  function design(layout: Placement[]) {
    change({ ...draft, solution: layout }, [...past.slice(-29), solution])
  }
  function updateWords(next: string[]) {
    change({ ...draft, words: next, solution: arrange(next) })
    playSound('tap')
  }
  function write(next: Saved[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      setNotice('Can’t save on this device. Export your puzzle to keep a copy.')
      return false
    }
    setSaved(next)
    setDeleting('')
    return true
  }
  function save() {
    const entry = { ...draft, id: draft.id ?? crypto.randomUUID?.() ?? Date.now().toString(36) }
    if (!write([entry, ...saved.filter(d => d.id !== entry.id)])) return
    onChange(entry)
    setNotice('Saved to My puzzles on this device.')
    playSound('match')
  }
  function open(d: Draft) {
    setComposing(!d.line)
    change(d)
    setLibrary(false)
    playSound('page')
  }
  async function read(file: File) {
    try {
      if (file.size > 12000) throw Error()
      const d = readDraft(JSON.parse(await file.text()))
      if (!d) throw Error()
      const level = makePuzzle(d)
      if (typeof level === 'string') throw Error()
      onChange(d)
      onPlay(level)
    } catch {
      setNotice('Choose a valid Wordtide puzzle file.')
    }
  }
  function build() {
    if (!line.trim()) return open(sample)
    if (options.length < 2) {
      setNotice('Use two different words with 2–8 letters each (A–Z).')
      return
    }
    const next = draftFor(line)
    if (!next.solution.some(p => p.vertical)) {
      setNotice('Try two words that share a letter, like “sea breeze”.')
      return
    }
    open(next)
  }
  const tip =
    ready && puzzle.linked
      ? puzzle.linked.map(i => words[i]).join(' and ') + ' will move together.'
      : ready && puzzle.stars
        ? 'Players will see stars at these crossings.'
        : ready && puzzle.fog
          ? 'Each fit uncovers the next part of your outline.'
          : ready && puzzle.openWater
            ? 'Any connected crossword will count.'
            : 'Drag to move a word. Tap to turn it.'
  const editing: Level = { title: '', line, words, solution, start: solution, fixed: [], openWater: true }
  function shuffle() {
    const next = arrange(words, solution)
    if (next.every(p => p.vertical === next[0].vertical)) {
      setNotice('Try words with more letters in common.')
      return
    }
    design(next)
    playSound('page')
  }
  return (
    <div className="workshop">
      <header className="studio-top">
        <h2 id="dialog-title">{library ? 'My puzzles' : 'Puzzle editor'}</h2>
        <button
          onClick={() => {
            setLibrary(!library)
            setDeleting('')
            setNotice('')
            playSound('page')
          }}>
          {library ? (
            <>
              <ArrowLeft />
              Editor
            </>
          ) : (
            'My puzzles'
          )}
        </button>
      </header>
      {library ? (
        <div className="shelf">
          <div className="shelf-tools">
            <button onClick={() => open(blank)}>
              <Plus />
              New puzzle
            </button>
            <button onClick={() => importer.current?.click()}>
              <Upload />
              Import & play
            </button>
            <input
              type="file"
              ref={importer}
              hidden
              accept=".wordtide,.letterdrift,.json,application/json"
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) void read(file)
                e.target.value = ''
              }}
            />
          </div>
          {notice && <p role="status">{notice}</p>}
          {saved.length === 0 && (
            <div className="empty-shelf">
              <Letter />
              <p>Save a puzzle in the editor to keep it here.</p>
            </div>
          )}
          {saved.map(d => (
            <div className="shelf-entry" key={d.id}>
              <button className="saved-title" onClick={() => open(d)} aria-label={'Edit ' + label(d)}>
                <Miniature level={{ ...d, fixed: [], start: d.solution }} />
                <span>
                  <strong>{label(d)}</strong>
                  <small>
                    {d.mode} · {d.words.length} words
                  </small>
                </span>
              </button>
              {deleting === d.id ? (
                <>
                  <button onClick={() => setDeleting('')}>Cancel</button>
                  <button
                    className="remove"
                    onClick={() => {
                      if (!write(saved.filter(s => s.id !== d.id))) return
                      if (draft.id === d.id) onChange({ ...draft, id: undefined })
                    }}>
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <SharePuzzle draft={d} label={label(d)} />
                  <button title="Export" aria-label={'Export ' + label(d)} onClick={() => download(d)}>
                    <Download />
                  </button>
                  <button title="Delete" aria-label={'Delete ' + label(d)} onClick={() => setDeleting(d.id)}>
                    <Trash2 />
                  </button>
                  <button
                    className="shelf-play"
                    aria-label={'Play ' + label(d)}
                    onClick={() => {
                      const level = makePuzzle(d)
                      if (typeof level === 'string') return
                      onChange(d)
                      onPlay(level)
                    }}>
                    <Play />
                  </button>
                </>
              )}
            </div>
          ))}
          {saved.length > 0 && <p className="shelf-note">Saved on this device. Download a file for backup.</p>}
        </div>
      ) : composing ? (
        <div className="new-letter">
          <Letter />
          <div className="letter-body">
            <label htmlFor="new-message">Write a secret message</label>
            <p id="letter-info">It’ll appear when someone solves your puzzle.</p>
            <textarea
              id="new-message"
              aria-label="Hidden message"
              aria-describedby={notice ? 'message-error' : 'letter-info'}
              aria-invalid={!!notice}
              rows={3}
              maxLength={110}
              placeholder="Wish you were here…"
              value={line}
              onChange={e => change({ ...blank, line: e.target.value })}
            />
            {notice && (
              <p id="message-error" role="status">
                {notice}
              </p>
            )}
            <button className={line.trim() ? 'primary' : 'example-link'} onClick={build}>
              {line.trim() ? 'Make puzzle' : 'Try an example'}
              <ArrowRight />
            </button>
          </div>
        </div>
      ) : (
        <div className="draft" data-style={draft.mode}>
          <div className="writing">
            <div className="compose">
              <label className="studio-label" htmlFor="editor-message">
                Hidden message
              </label>
              <div className="message-fields">
                <textarea
                  id="editor-message"
                  rows={2}
                  value={line}
                  maxLength={110}
                  placeholder="Write a line for someone to uncover…"
                  onFocus={e => {
                    if (draft.line === sample.line && !draft.id) e.target.select()
                  }}
                  onChange={e => {
                    const next = e.target.value
                    if (choices(next).join() === options.join()) change({ ...draft, line: next }, past)
                    else change({ ...draft, ...draftFor(next), mode: draft.mode, title: draft.title })
                  }}
                />
                <input
                  className="title-field"
                  aria-label="Puzzle title"
                  placeholder="Title"
                  value={draft.title}
                  maxLength={18}
                  onChange={e => change({ ...draft, title: e.target.value }, past)}
                />
              </div>
            </div>
            {options.length > 0 && (
              <div className="piece-choice">
                <span className="studio-label">Puzzle words</span>
                <div className="tokens">
                  {options.map(w => {
                    const i = words.indexOf(w)
                    return (
                      <button
                        key={w}
                        className={'color-' + i}
                        aria-pressed={i >= 0}
                        disabled={i < 0 && words.length >= 6}
                        onClick={() => updateWords(i < 0 ? [...words, w] : words.filter(s => s !== w))}>
                        {w}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="design">
            {hasPieces && (
              <div className="design-tools">
                <label className="rule-picker">
                  <select
                    aria-label="Puzzle style"
                    value={draft.mode}
                    onChange={e => change({ ...draft, mode: e.target.value as Draft['mode'] }, past)}>
                    {modes.map(mode => (
                      <option key={mode}>{mode}</option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
                <button
                  aria-label="Undo layout change"
                  disabled={!past.length}
                  onClick={() => change({ ...draft, solution: past[past.length - 1] }, past.slice(0, -1))}>
                  <Undo2 />
                </button>
                <button aria-label="Arrange" onClick={shuffle}>
                  <Shuffle />
                  <span>Arrange</span>
                </button>
              </div>
            )}
            {hasPieces && (
              <div className="design-board">
                <Board
                  ref={area}
                  editing
                  design={ready ? puzzle : undefined}
                  level={editing}
                  board={solution}
                  guide={null}
                  hint={null}
                  blocked={false}
                  onMove={move => {
                    const next = applyMove(editing, solution, move)
                    if (!next) return
                    design(next)
                    playSound('drop')
                  }}
                  onMessage={setNotice}
                  onBoardPress={() => setNotice('')}
                />
              </div>
            )}
            <p role="status" className={!ready ? 'issue' : ''}>
              {notice || (ready ? tip : puzzle)}
            </p>
          </div>
          {hasPieces && (
            <div className="studio-actions">
              {canLink ? (
                <SharePuzzle draft={draft} disabled={!ready} />
              ) : (
                <button
                  aria-label="Export puzzle"
                  title="Export puzzle"
                  disabled={!ready}
                  onClick={() => download(draft)}>
                  <Download />
                  Export
                </button>
              )}
              <button disabled={!ready || unchanged} onClick={save}>
                {unchanged ? (
                  <>
                    <Check />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark />
                    {savedVersion ? 'Update' : 'Save'}
                  </>
                )}
              </button>
              <button
                className="primary"
                disabled={!ready}
                onClick={() => {
                  if (ready) onPlay(puzzle)
                }}>
                <Play fill="currentColor" />
                Play
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
