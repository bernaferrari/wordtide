export type GraphReport = {
  family: string
  title: string
  layouts: number
  paths: number
  distance: number[]
  edges: number[][]
  actions: string[][]
}

const games: GraphReport[] = JSON.parse(document.getElementById('data')!.textContent!)
const select = document.querySelector('select')!
const svg = document.querySelector('svg')!
const nav = document.querySelector('nav')!
for (const [i, g] of games.entries()) select.add(new Option(i + 1 + ' · ' + g.family + ' / ' + g.title, String(i)))
function chart(active = 0) {
  const { distance, paths, edges, actions } = games[select.selectedIndex]
  const depth = Math.max(...distance)
  const columns = Array.from({ length: depth + 1 }, (_, i) => distance.flatMap((d, n) => (d === i ? [n] : [])))
  const points = distance.map((d, i) => [
    48 + ((depth - d) * 864) / depth,
    (400 * (columns[d].indexOf(i) + 1)) / (columns[d].length + 1),
  ])
  const stats = document.getElementById('metrics')!
  stats.replaceChildren()
  for (const [key, value] of [
    ['Positions', distance.length],
    ['Minimum moves', distance[0]],
    ['First moves', edges[0].length],
    ['Shortest routes', paths],
    ['Endings', columns[0].length],
  ] as const) {
    const item = document.createElement('small')
    const number = document.createElement('b')
    number.textContent = String(value)
    item.append(number, key)
    stats.append(item)
  }
  svg.replaceChildren()
  function draw(type: 'line' | 'circle', attrs: Record<string, number | string>) {
    const item = document.createElementNS('http://www.w3.org/2000/svg', type)
    for (const [k, v] of Object.entries(attrs)) item.setAttribute(k, String(v))
    svg.append(item)
    return item
  }
  function link(i: number, j: number, css: string) {
    const [x1, y1] = points[i],
      [x2, y2] = points[j]
    draw('line', { x1, y1, x2, y2, class: css })
  }
  edges.forEach((list, i) =>
    list.forEach(j => {
      if (i < j || !edges[j].includes(i)) link(i, j, '')
    }),
  )
  for (let i = active; distance[i] > 0;) {
    const j = edges[i].find(n => distance[n] < distance[i])
    if (j === undefined) throw Error('No path from position ' + i)
    link(i, j, 'route')
    i = j
  }
  points.forEach(([cx, cy], i) => {
    const item = draw('circle', {
      cx,
      cy,
      r: i === active ? 12 : 9,
      class: (i === 0 ? 'start' : distance[i] === 0 ? 'goal' : '') + (active === i ? ' active' : ''),
    })
    item.onclick = () => chart(i)
  })
  const left = distance[active]
  document.getElementById('selected')!.textContent = left
    ? left + (left === 1 ? ' move' : ' moves') + ' from a solution'
    : 'Puzzle solved'
  nav.replaceChildren()
  function button(text: string, i: number, css = '') {
    const b = document.createElement('button')
    b.textContent = text
    b.className = css
    b.onclick = () => chart(i)
    nav.append(b)
  }
  if (active) button('Back to start', 0)
  edges[active].forEach((n, i) => button(actions[active][i], n, distance[n] < left ? 'next' : ''))
}
select.onchange = () => chart()
select.selectedIndex = 7
chart()
