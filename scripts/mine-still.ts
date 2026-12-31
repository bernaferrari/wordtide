// Look for boards with one finish that cannot be reached by ignoring the
// weather. Usage: node scripts/mine-still.ts SUN,TIDE,BOAT [seconds] [extra words to add]
import {
  type Board,
  cellsOf,
  COLUMNS,
  ROWS,
  type Slot,
  solutions,
  windFrom,
  worldOf,
  GUST,
} from '../src/still/engine.ts'

const required = process.argv[2].split(',')
const seconds = Number(process.argv[3] ?? 10)
const extra = Number(process.argv[4] ?? 0)
const pool = (
  process.argv[5] ??
  'GULL,HILL,PALM,PINE,SAIL,SAND,SHORE,CLOUD,WAVES,SEA,PIER,ISLE,ISLAND,LIGHT,SALT,REST,REEDS,STONE,DUNES,COVE,BAY,PORT,NEST,ROPE,ANCHOR,HARBOR,STILL,DRIFT,HOME,TREE,RAIN,LAMP'
).split(',')
const sky = new Set([
  'SUN',
  'STAR',
  'MOON',
  'KITE',
  'GULL',
  'CLOUD',
  'SKY',
  'WIND',
  'HILL',
  'PALM',
  'PINE',
  'TREE',
  'NEST',
  'RAIN',
  'LAMP',
  'STARS',
  'GULLS',
])
const wet = new Set(['FISH', 'REEF', 'WHALE', 'SHELL', 'CORAL'])
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const chance = (p: number) => Math.random() < p

type Set_ = { word: string; row: number; col: number; down: boolean }
function lay(words: string[], level: number, wind: number, night: boolean): Set_[] | undefined {
  const grid = new Map<number, { letter: string; across: boolean; down: boolean }>()
  const out: Set_[] = []
  const fits = (s: Set_) => {
    const { word, row, col, down } = s
    const end = down ? row + word.length - 1 : col + word.length - 1
    if (row < 0 || col < 0 || (down ? end >= ROWS || col >= COLUMNS : end >= COLUMNS || row >= ROWS)) return false
    const at = (r: number, c: number) =>
      r < 0 || c < 0 || r >= ROWS || c >= COLUMNS ? undefined : grid.get(r * COLUMNS + c)
    if (down ? at(row - 1, col) || at(end + 1, col) : at(row, col - 1) || at(row, end + 1)) return false
    for (let i = 0; i < word.length; i++) {
      const r = down ? row + i : row,
        c = down ? col : col + i
      const here = at(r, c)
      if (here) {
        if (here.letter !== word[i] || (down ? here.down : here.across)) return false
      } else if (down ? at(r, c - 1) || at(r, c + 1) : at(r - 1, c) || at(r + 1, c)) return false
    }
    const foot = down ? end : row
    if (word === 'TIDE') return row === level
    if (word === 'BOAT') return foot === level - 1 || (down && foot === level)
    if (word === 'SUN') return night ? row >= level : foot < level
    if (word === 'WIND')
      return foot < level && col + (down ? 0 : 1.5) !== 3 && (col + (down ? 0 : 1.5) < 3 ? 1 : -1) === wind
    if (wet.has(word)) return row >= level
    if (sky.has(word)) return foot < level
    return true
  }
  const queue = [...words].sort(() => Math.random() - 0.5)
  let turns = 0
  while (queue.length && turns++ < 40) {
    const word = queue.shift()!
    const options: Set_[] = []
    for (let row = 0; row < ROWS; row++)
      for (let col = 0; col < COLUMNS; col++)
        for (const down of [false, true]) {
          const s = { word, row, col, down }
          if (!fits(s)) continue
          const touches = cellsOf({ ...s, size: word.length }).filter(cell => grid.has(cell)).length
          if (!out.length || touches) for (let k = 0; k < (touches > 1 ? 12 : 1); k++) options.push(s)
        }
    if (!options.length) {
      queue.push(word)
      continue
    }
    const s = pick(options)
    out.push(s)
    cellsOf({ ...s, size: word.length }).forEach((cell, i) => {
      const old = grid.get(cell)
      grid.set(cell, { letter: word[i], across: !!old?.across || !s.down, down: !!old?.down || s.down })
    })
  }
  return queue.length ? undefined : out
}

function permutations(board: Board) {
  let near = 0
  let naive = 0
  const seats = board.words.map(() => -1)
  const used = board.slots.map(() => false)
  const walk = (w: number) => {
    if (w === board.words.length) {
      const world = worldOf(board, seats)
      const all = world.settled === board.words.length
      if ((all && world.clashes.size === 1) || (!world.clashes.size && world.settled === board.words.length - 1)) near++
      // Would it read if nothing had moved?
      const grid = new Map<number, string>()
      let ok = true
      seats.forEach((s, i) =>
        cellsOf(board.slots[s]).forEach((cell, k) => {
          if (grid.has(cell) && grid.get(cell) !== board.words[i][k]) ok = false
          grid.set(cell, board.words[i][k])
        }),
      )
      if (ok && seats.some((s, i) => s !== board.answer[i])) naive++
      return
    }
    board.slots.forEach((slot, i) => {
      if (used[i] || slot.size !== board.words[w].length) return
      used[i] = true
      seats[w] = i
      walk(w + 1)
      used[i] = false
    })
  }
  walk(0)
  return { near, naive }
}

const best: { score: number; board: Board; note: string }[] = []
const stop = Date.now() + seconds * 1000
const seen = new Set<string>()
while (Date.now() < stop) {
  const words = [...required]
  const more = pool.filter(w => !words.includes(w)).sort(() => Math.random() - 0.5)
  words.push(...more.slice(0, extra))
  const level = 2 + Math.floor(Math.random() * 5)
  const wind = words.includes('WIND') ? pick([-1, 1]) : 0
  const night = words.includes('STAR') || words.includes('MOON') ? true : words.includes('SUN') && chance(0.2)
  if (night && !words.includes('SUN')) continue
  const laid = lay(words, level, wind, night)
  if (!laid) continue
  const sea = words.includes('TIDE') ? 2 + Math.floor(Math.random() * 6) : level
  if (words.includes('TIDE') && Math.abs(sea - level) < 1) continue
  const slots: Slot[] = laid.map(s => {
    const slot: Slot = { row: s.row, col: s.col, size: s.word.length }
    if (s.down) slot.down = true
    if (s.word === 'BOAT') {
      slot.ride = wind && chance(0.6) ? 'both' : 'water'
      if (!words.includes('TIDE') && !wind) delete slot.ride
      else slot.row += sea - level
    }
    if (s.word === 'KITE' && wind) slot.ride = 'wind'
    if (slot.ride === 'wind' || slot.ride === 'both') slot.col -= wind * GUST
    if (s.word === 'STAR' || s.word === 'MOON') slot.only = 'night'
    if (wet.has(s.word) && sea > s.row) slot.only = 'deep'
    return slot
  })
  const order = slots.map((_, i) => i).sort((a, b) => slots[a].row - slots[b].row || slots[a].col - slots[b].col)
  const board: Board = { words: laid.map(s => s.word), slots: order.map(i => slots[i]), sea, answer: [] }
  board.answer = laid.map((_, i) => order.indexOf(i))
  if (!worldOf(board, board.answer).done) continue
  // Whatever the weather, slots stay on the page and never lie along each other.
  const levels = new Set([sea])
  const winds = new Set([0])
  board.slots.forEach(s => {
    if (s.size !== 4) return
    if (words.includes('TIDE') && s.ride !== 'water' && s.ride !== 'both') levels.add(s.row)
    if (words.includes('WIND') && s.ride !== 'wind' && s.ride !== 'both') winds.add(windFrom(s))
  })
  let sound = true
  for (const l of levels)
    for (const w of winds) {
      const lines = [new Set<number>(), new Set<number>()]
      for (const s of board.slots) {
        const row = s.row + (s.ride === 'water' || s.ride === 'both' ? l - sea : 0)
        const col = s.col + (s.ride === 'wind' || s.ride === 'both' ? w * GUST : 0)
        const foot = row + (s.down ? s.size - 1 : 0)
        const side = col + (s.down ? 0 : s.size - 1)
        if (row < 0 || col < 0 || foot >= ROWS || side >= COLUMNS) sound = false
        for (const cell of cellsOf({ ...s, row, col })) {
          const line = lines[s.down ? 1 : 0]
          if (line.has(cell)) sound = false
          line.add(cell)
        }
      }
    }
  if (!sound) continue
  if (words.includes('WIND') && board.slots.some(s => s.down && s.col === 3 && s.size === 4)) continue
  if (solutions(board).length !== 1) continue
  const key = JSON.stringify(board.slots)
  if (seen.has(key)) continue
  seen.add(key)
  const crossings =
    laid.reduce((n, s) => n + s.word.length, 0) -
    new Set(laid.flatMap(s => cellsOf({ ...s, size: s.word.length }))).size
  const { near, naive } = permutations(board)
  const score =
    Math.min(near, 14) + (crossings - laid.length + 1) * 6 + Math.min(naive, 3) * 5 + levels.size * 2 + winds.size
  const solved = worldOf(board, board.answer)
  const lines = Array.from(
    { length: ROWS },
    (_, r) =>
      (r >= solved.level ? '~' : ' ') +
      Array.from({ length: COLUMNS }, (_, c) => {
        const s = laid.find(s => cellsOf({ ...s, size: s.word.length }).includes(r * COLUMNS + c))
        return s ? s.word[s.down ? r - s.row : c - s.col] : '·'
      }).join(' '),
  )
  const start = worldOf(
    board,
    board.words.map(() => -1),
  )
  const rest = Array.from(
    { length: ROWS },
    (_, r) =>
      (r >= start.level ? '~' : ' ') +
      Array.from({ length: COLUMNS }, (_, c) => {
        const i = start.places.findIndex(s => cellsOf(s).includes(r * COLUMNS + c))
        return i < 0 ? '·' : board.slots[i].only ? '?' : board.slots[i].ride ? '≈' : '□'
      }).join(' '),
  )
  best.push({
    score,
    board,
    note:
      `score ${score} near ${near} naive ${naive} cross ${crossings} levels ${levels.size} winds ${winds.size}\n` +
      lines.map((l, i) => l + '     ' + rest[i]).join('\n'),
  })
  best.sort((a, b) => b.score - a.score)
  best.length = Math.min(best.length, 60)
}
const shown = new Set<string>()
let count = 0
for (const b of best) {
  const key = [...b.board.words].sort().join() + b.note.split('\n')[1]
  if (shown.has(key) || count++ >= Number(process.argv[6] ?? 6)) continue
  shown.add(key)
  console.log(b.note + '\n' + JSON.stringify(b.board) + '\n')
}
console.log(seen.size, 'boards')
