import { layoutsFor } from '../game/composer.ts'
import { deal, links } from '../game/deal.ts'
import { canPlace, samePlacement, swapped } from '../game/rules.ts'
import { alignedTurn } from '../game/movement.ts'
import type { Level, Placement } from '../game/types.ts'
import type { Page, Story } from './stories.ts'

export type Rule = 'plain' | 'dawn' | 'ebb' | 'crossing' | 'wings' | 'reflection' | 'twilight' | 'bridge' | 'home'
const sequence: Rule[] = ['dawn', 'ebb', 'crossing', 'wings', 'reflection', 'twilight', 'bridge', 'home']
export type Puzzle = {
  back?: string
  echo?: Page['echo']
  level: Level
  rule: Rule
  alternate?: string
  reference?: string
}

function compose(page: Page, rule: Rule): Puzzle {
  if (page.layout) return { rule, level: page.layout }
  const words = page.pieces.normalize('NFC').trim().split(/\s+/)
  if (
    new Set(words).size !== words.length ||
    words.some(
      word => word.length < 2 || word.length > 9 || !/^\p{L}+$/u.test(word) || word.length !== [...word].length,
    )
  )
    throw Error('Check the pieces on ' + page.title)
  if (page.alternate && rule !== 'twilight')
    throw Error('Choose twilight for ' + page.title + ' to enable a second reading.')
  const options = layoutsFor(words)
  for (const solution of options) {
    const edges = links(words, solution)
    const degree = words.map((_, i) => edges.filter(pair => pair.includes(i)).length)
    const hub = degree.indexOf(Math.max(...degree))
    const level: Level = { title: page.title, line: page.line, words, solution, start: solution, fixed: [] }
    if (rule === 'twilight' && page.alternate && !swapped(level, solution, 0, 1)) continue
    if (rule === 'dawn') level.fixed = [hub]
    if (rule === 'ebb') {
      // Start at the tip of a chain. Each crossing uncovers the next slot.
      if (!degree.includes(1)) continue
      level.fixed = [degree.indexOf(1)]
      level.fog = true
    }
    if (rule === 'crossing' || rule === 'wings' || rule === 'home') {
      // Teach the gestures separately. First carry a pair, then turn one.
      // In fog both halves of the first target must be visible together.
      const pairs =
        rule === 'home'
          ? edges.toSorted(([a, b], [c, d]) => words[a].length + words[b].length - words[c].length - words[d].length)
          : edges
      for (const linked of pairs) {
        const start = deal({ ...level, linked })
        if (!start) continue
        const turns = start[linked[0]].vertical !== solution[linked[0]].vertical
        if (turns !== (rule === 'wings')) continue
        return { level: { ...level, start, linked, fog: rule === 'home' }, rule }
      }
      continue
    }
    if (rule === 'bridge') {
      // Leave a gap between two distinct branches. The longest connection
      // has to make sense on both sides.
      const ends = edges.filter(pair => pair.includes(hub)).map(pair => pair.find(i => i !== hub)!)
      if (ends.length < 2) continue
      const start = deal(level, ends.slice(0, 2))
      if (start) return { level: { ...level, start }, rule }
      continue
    }
    if (rule === 'reflection') {
      const pair = words.flatMap((w, i) =>
        words.flatMap((v, j) =>
          i < j &&
          w.length === v.length &&
          !edges.some(pair => pair.includes(i) && pair.includes(j)) &&
          !swapped(level, solution, i, j)
            ? [[i, j]]
            : [],
        ),
      )[0]
      if (!pair) continue
      const [i, j] = pair
      const start = deal(level, pair)
      if (!start) continue
      start[i] = solution[j]
      start[j] = solution[i]
      return { level: { ...level, start }, rule }
    }
    const start = deal(level)
    if (!start) continue
    if (rule === 'ebb') {
      // Give the second board an intentional one-tap pivot.
      const mid = degree.indexOf(2)
      if (mid >= 0) {
        const slot = solution[mid]
        for (let i = 0; i < words[mid].length; i++) {
          const candidate = start.slice()
          candidate[mid] = {
            vertical: !slot.vertical,
            x: slot.x + (slot.vertical ? -i : i),
            y: slot.y + (slot.vertical ? i : -i),
          }
          if (canPlace(level, candidate, mid, candidate[mid]) && alignedTurn(level, candidate, mid)) {
            return { rule, level: { ...level, start: candidate } }
          }
        }
      }
    }
    return { rule, level: { ...level, start }, alternate: page.alternate }
  }
  throw Error(
    'No layout for ' + page.title + ' (' + page.pieces + '). Try different crossing words or supply a layout.',
  )
}

export function compile(story: Story) {
  return story.pages.map((page, i) => ({
    ...compose(page, page.rule ?? sequence[i % sequence.length]),
    reference: page.reference,
    echo: page.echo,
    back: page.back,
  }))
}

export function seated(level: Level, board: Placement[], i: number) {
  return level.solution.some((p, j) => level.words[i].length === level.words[j].length && samePlacement(p, board[i]))
}
