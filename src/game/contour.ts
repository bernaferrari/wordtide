type Point = [number, number]

// Trace each exposed edge once. Loops inside a crossword (four or more
// interlocking words) produce extra closed paths cut out by even-odd fill.
export function contour(mask: boolean[][], insideRadius = 50): string {
  const edges = new Map<number, number[]>()
  function edge(from: number, to: number) {
    const exits = edges.get(from)
    if (exits) exits.push(to)
    else edges.set(from, [to])
  }
  mask.forEach((row, y) =>
    row.forEach((inside, x) => {
      if (!inside) return
      const k = y * 10 + x
      if (!mask[y - 1]?.[x]) edge(k, k + 1)
      if (!row[x + 1]) edge(k + 1, k + 11)
      if (!mask[y + 1]?.[x]) edge(k + 11, k + 10)
      if (!row[x - 1]) edge(k + 10, k)
    }),
  )

  const paths: string[] = []
  while (edges.size) {
    const start = edges.keys().next().value!
    let current = start
    const points: number[] = []
    do {
      points.push(current)
      const exits = edges.get(current)
      if (!exits) throw new Error('Disconnected crossword contour')
      // At a shared corner, turn right to stay on the current island.
      // Leave the other exit for the neighboring outline.
      const incoming = current - points[points.length - 2]
      const right = Math.abs(incoming) === 1 ? incoming * 10 : -incoming / 10
      const next = exits.length === 2 && exits[0] - current === right ? exits.shift()! : exits.pop()!
      if (!exits.length) edges.delete(current)
      current = next
    } while (current !== start)
    const vertices = points
      .filter((b, i) => {
        const a = points[(i + points.length - 1) % points.length]
        const c = points[(i + 1) % points.length]
        return b - a !== c - b
      })
      .map((b): Point => [(b % 10) * 100, Math.floor(b / 10) * 100])
    // Half a cell gives every exposed end a true semicircle concentric
    // with the word inside it. Reverse the sweep at inside corners.
    const inset = (a: Point, b: Point, radius: number) => a.map((v, i) => v + Math.sign(b[i] - v) * radius).join(' ')
    paths.push(
      vertices
        .map((v, i) => {
          const before = vertices[(i + vertices.length - 1) % vertices.length]
          const after = vertices[(i + 1) % vertices.length]
          const cross = (v[0] - before[0]) * (after[1] - v[1]) - (v[1] - before[1]) * (after[0] - v[0])
          const radius = cross > 0 ? 50 : insideRadius
          return (
            (i ? 'L' : 'M') +
            inset(v, before, radius) +
            'A' +
            radius +
            ' ' +
            radius +
            ' 0 0 ' +
            (cross > 0 ? '1 ' : '0 ') +
            inset(v, after, radius)
          )
        })
        .join('') + 'Z',
    )
  }
  return paths.join('')
}
