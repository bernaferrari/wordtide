import boards from './boards.json' with { type: 'json' }
import { analyze } from '../game/rules.ts'
import type { Level } from '../game/types.ts'
import { cardSize, cardsPerSea, decode, type Stop, type Rule } from './route.ts'

export const stops = boards as Stop[]
export const subjects = ['coast', 'forest', 'city']
export const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
export const voyage = params.has('voyage') && !['daily', 'cut', 'variations', 'book'].some(key => params.has(key))
function preference() {
  try {
    return new URLSearchParams(localStorage.getItem('wordtide.voyage.preferences') ?? '')
  } catch {
    return new URLSearchParams()
  }
}
const saved = voyage ? preference() : new URLSearchParams()
export const inPortuguese = (params.get('lang') ?? saved.get('lang')) === 'pt'
export const topic = Math.max(0, subjects.indexOf(params.get('topic') ?? saved.get('topic') ?? ''))
export const pack = topic + (inPortuguese ? subjects.length : 0)
export const setting = (theme: number, pt: boolean) =>
  '?voyage&topic=' + subjects[theme] + '&lang=' + (pt ? 'pt' : 'en')

export const seaNames = inPortuguese
  ? ['Maré baixa', 'Mata adentro', 'Luzes da cidade', 'Via Láctea', 'Alto-mar', 'De volta ao lar']
  : ['Low tide', 'Into the woods', 'City lights', 'Milky Way', 'Open sea', 'Homeward']
export const subjectNames = inPortuguese ? ['Litoral', 'Floresta', 'Cidade'] : ['Coast', 'Forest', 'City']
export const seaAt = (id: number) => Math.floor(id / (cardSize * cardsPerSea))
export const ruleNames: Record<Rule, string> = inPortuguese
  ? {
      classic: 'Cruzamentos',
      exchange: 'Troca',
      islands: 'Ilhas',
      fog: 'Neblina',
      linked: 'Elo',
      stars: 'Constelação',
      tangle: 'Emaranhado',
    }
  : {
      classic: 'Crossings',
      exchange: 'Exchange',
      islands: 'Islands',
      fog: 'Fog',
      linked: 'Linked words',
      stars: 'Star map',
      tangle: 'Tangle',
    }
export function stopLevel(id: number, variant: number): Level {
  const { rule, solution, start, fills, fixed, pair } = stops[id]
  const level: Level = {
    title: ruleNames[rule],
    line: '',
    words: fills[variant].split(' '),
    fixed,
    start: start.map(decode),
    solution: solution.map(decode),
    linked: pair,
    fog: rule === 'fog',
    voyage: true,
  }
  if (rule === 'stars') level.stars = analyze(level, level.solution).crossings
  return level
}
export const voyageLevels = () => stops.map((_, id) => stopLevel(id, pack))

// A link lands as one piece. A closed cycle of n misplaced words takes
// n-1 swaps. The compiler tests that a route within this budget exists.
export function targetMoves(id: number) {
  const { start, solution, pair } = stops[id]
  const misplaced = start.filter((p, i) => solution[i] !== p)
  const seated = misplaced.filter(p => solution.includes(p))
  const cycle = seated.length > 1 && seated.every(p => seated.includes(start[solution.indexOf(p)]))
  return misplaced.length - Number(!!pair) - Number(cycle)
}
