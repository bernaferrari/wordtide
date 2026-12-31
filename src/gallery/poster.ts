import { inks } from './Art'
import type { Placement } from '../game/types'
import { cells } from '../game/rules'
export function printBoard(title: string, line: string, words: string[], board: Placement[]) {
  const runs = board.map((p, i) => cells(words[i], p))
  const xs = runs.flat().map(c => c.x),
    ys = runs.flat().map(c => c.y)
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys)
  const width = Math.max(...xs) - x0 + 1,
    height = Math.max(...ys) - y0 + 1
  const ink = new Map<number, { letter: string; writers: number[] }>()
  runs.forEach((run, i) =>
    run.forEach(({ x, y }, j) => {
      const n = (y - y0) * width + x - x0
      ink.set(n, { letter: words[i][j], writers: [...(ink.get(n)?.writers ?? []), i] })
    }),
  )
  poster({ title, line, width, height }, ink)
}
export function poster(
  s: { title: string; line: string; width: number; height: number },
  ink: Map<number, { letter: string; writers: number[] }>,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1500
  const c = canvas.getContext('2d')!
  c.fillStyle = '#faf4e5'
  c.fillRect(0, 0, 1200, 1500)
  c.textAlign = 'center'
  c.fillStyle = '#154645'
  c.font = '500 34px Outfit'
  c.fillText('W O R D T I D E     /     ' + s.title.toUpperCase(), 600, 145, 1000)
  const size = Math.min(150, 880 / s.width, 740 / s.height)
  c.textBaseline = 'middle'
  c.font = '600 ' + size * 0.56 + 'px Outfit'
  for (const [n, { letter, writers }] of ink) {
    const x = 600 + ((n % s.width) - (s.width - 1) / 2) * size,
      y = 640 + (Math.floor(n / s.width) - (s.height - 1) / 2) * size
    c.fillStyle = writers.length > 1 ? '#e7af45' : inks[writers[0] % 6]
    c.beginPath()
    c.roundRect(x - size * 0.475, y - size * 0.475, size * 0.95, size * 0.95, 12)
    c.fill()
    c.fillStyle = writers.length > 1 ? '#193e42' : '#fff9e7'
    c.fillText(letter, x, y)
  }
  c.fillStyle = '#183e42'
  c.font = 'italic 58px Georgia'
  const lines = ['']
  for (const part of s.line.split(' ')) {
    if (c.measureText(lines.at(-1) + ' ' + part).width > 970) lines.push(part)
    else lines[lines.length - 1] = (lines.at(-1) + ' ' + part).trim()
  }
  lines.forEach((line, i) =>
    c.fillText(line, 600, 1250 + Math.min(76, 360 / lines.length) * (i - (lines.length - 1) / 2), 1000),
  )
  const link = document.createElement('a')
  link.download = s.title + '.png'
  link.href = canvas.toDataURL()
  link.click()
}
