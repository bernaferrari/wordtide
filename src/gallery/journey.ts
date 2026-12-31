import { homecoming } from './islands.ts'
import { descriptions, studies } from './words.ts'

export const journey = [...studies, ...homecoming]
export const chapters = Array.from({ length: 8 }, (_, i) => {
  const pages = journey.slice(i * 5, i * 5 + 5)
  const first = pages[0]
  return {
    title: 'kind' in first ? descriptions[first.kind][0] : 'Homecoming',
    pages,
    word: pages.map(p => p.line[0]).join(''),
    accent: ['#ffb297', '#66f2ee', '#b2ceff', '#ffd594', '#f4afff', '#8ef9d4', '#ff9caa', '#ffcf8c'][i],
    sky: [0, 1, 4, 5, 4, 1, 2, 3][i],
    theme: ([0, 'water', 1, 3, 'stars', 4, 2, 5] as const)[i],
  }
})
export const message = chapters.map(c => c.word).join(' ')
export const complete = (done: Set<string>) => journey.every((_, i) => done.has('words.' + i))
export function resume(done: Set<string>, last: number) {
  if (Number.isInteger(last) && journey[last] && !done.has('words.' + last)) return last
  return Math.max(
    0,
    journey.findIndex((_, i) => !done.has('words.' + i)),
  )
}
