type Point = [number, number]

// Trace each exposed edge once. Loops inside a crossword (four or more
// interlocking words) produce extra closed paths cut out by even-odd fill.
export function contour(mask: boolean[][]): string {
  const edges = new Map<number, number>()
  mask.forEach((row, y) => row.forEach((inside, x) => {
    if (!inside) return
    const k = y * 10 + x
    if (!mask[y - 1]?.[x]) edges.set(k, k + 1)
    if (!row[x + 1]) edges.set(k + 1, k + 11)
    if (!mask[y + 1]?.[x]) edges.set(k + 11, k + 10)
    if (!row[x - 1]) edges.set(k + 10, k)
  }))

  const paths: string[] = []
  while (edges.size) {
    const start = edges.keys().next().value!
    let current = start
    const points: number[] = []
    do {
      points.push(current)
      const next = edges.get(current)
      if (next == null) throw new Error('Disconnected crossword contour')
      edges.delete(current)
      current = next
    } while (current !== start)
    const vertices = points.filter((b, i) => {
      const a = points[(i + points.length - 1) % points.length]
      const c = points[(i + 1) % points.length]
      return b - a !== c - b
    }).map((b): Point => [(b % 10) * 100, Math.floor(b / 10) * 100])
    const inset = (a: Point, b: Point) => a.map((v, i) => v + Math.sign(b[i] - v) * 35).join(' ')
    paths.push(vertices.map((v, i) => {
      const before = vertices[(i + vertices.length - 1) % vertices.length]
      const after = vertices[(i + 1) % vertices.length]
      return (i ? 'L' : 'M') + inset(v, before) + 'Q' + v.join(' ') + ' ' + inset(v, after)
    }).join('') + 'Z')
  }
  return paths.join('')
}
