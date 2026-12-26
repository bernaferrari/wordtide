import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookMarked,
  Check,
  Download,
  Play,
  Plus,
  Save,
  Shuffle,
  Trash2,
  Undo2,
  Upload,
  ChevronDown,
  Sparkles,
} from 'lucide-react'
import { Miniature } from './LevelMenu'
import { Board } from './Board'
import { SharePuzzle, canLink } from './SharePuzzle'
import { arrange, choices, draftFor, makePuzzle, modes, readDraft, type Draft } from './game/composer'
import { placed } from './game/pieces'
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
  a.download = (draft.title.trim().replace(/[^a-z\d -]/gi, '') || 'My puzzle') + '.letterdrift'
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

const sample = draftFor('Stars shine over the sea.')
const label = (d: Draft) =>
  d.title.trim() ||
  d.words
    .slice(0, 2)
    .map(w => w[0] + w.slice(1).toLowerCase())
    .join(' & ')
export function Studio({
  draft = sample,
  onChange,
  onPlay,
}: {
  draft?: Draft
  onChange: (d: Draft) => void
  onPlay: (level: Level) => void
}) {
  const [saved, setSaved] = useState(load)
  const [library, setLibrary] = useState(false)
  const [deleting, setDeleting] = useState('')
  const [notice, setNotice] = useState('')
  const [past, setPast] = useState<Placement[][]>([])
  const area = useRef<HTMLDivElement>(null)
  const importer = useRef<HTMLInputElement>(null)
  const { words, line, solution } = draft
  const puzzle = useMemo(() => makePuzzle(draft), [draft])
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
      setNotice('Choose a valid Letterdrift puzzle file.')
    }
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
            <>
              <BookMarked />
              My puzzles
            </>
          )}
        </button>
      </header>
      {library ? (
        <div className="shelf">
          <div className="shelf-tools">
            <button onClick={() => open(draftFor(''))}>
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
              accept=".letterdrift,.json,application/json"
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
              <BookMarked />
              <p>Save a puzzle in the editor to keep it here.</p>
              <button onClick={() => setLibrary(false)}>Open editor</button>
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
                    if (choices(next).join() === choices(line).join()) change({ ...draft, line: next }, past)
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
            <div className="piece-choice">
              <span className="studio-label">Pieces · {words.length} selected</span>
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
                {!options.length && <span>Choose 2–6 words from your message.</span>}
              </div>
            </div>
            <label className="rule-picker">
              <span className="studio-label">Puzzle style</span>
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
          </div>
          <div className="design">
            <div className="design-tools">
              <span className="studio-label">Solution</span>
              <button
                aria-label="Undo layout change"
                disabled={!past.length}
                onClick={() => change({ ...draft, solution: past[past.length - 1] }, past.slice(0, -1))}>
                <Undo2 />
              </button>
              <button aria-label="Arrange" disabled={words.length < 2} onClick={shuffle}>
                <Shuffle />
                <span>Arrange</span>
              </button>
            </div>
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
                onMove={({ index, to }) => {
                  design(placed(editing, solution, index, to))
                  playSound('drop')
                }}
                onMessage={setNotice}
                onCancelHint={() => setNotice('')}
              />
              {!words.length && <Sparkles className="blank-board" />}
            </div>
            <p role="status" className={!ready ? 'issue' : ''}>
              {notice || (ready ? tip : puzzle)}
            </p>
          </div>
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
                  <Save />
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
        </div>
      )}
    </div>
  )
}
