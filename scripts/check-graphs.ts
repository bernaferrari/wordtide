import { explore, position } from '../src/trials/graph.ts'
import { mix } from '../src/trials/mix.ts'
import type { Trial } from '../src/trials/types.ts'
import type { GraphReport } from './graph-report.ts'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer, transformWithOxc } from 'vite'

const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, logLevel: 'error' })
try {
  const names = ['Drift', 'Confluence', 'Hinges']
  const groups: Trial[][] = await Promise.all(
    names.map(async name => (await server.ssrLoadModule('/src/trials/' + name + '.tsx'))[name.toLowerCase()]),
  )
  assert.deepEqual(
    groups.map(set => set.length),
    [4, 4, 4],
  )
  assert.equal(new Set(mix.map(position)).size, 12)
  const data: GraphReport[] = []
  const signatures = new Set<string>()
  for (const [family, index] of mix) {
    const trial = groups[family][index]
    // Test all physical layouts, including either half of a compound being
    // moved. Count strategically identical choices only once in the report.
    const actual = explore(trial, position)
    const g = trial.identity ? explore(trial, trial.identity) : actual
    for (const [i, state] of actual.states.entries()) {
      assert(Number.isFinite(actual.distance[i]), trial.title + ' has a stranded position')
      const j = g.index(state)
      assert.equal(actual.distance[i], g.distance[j])
      assert.deepEqual(new Set(actual.edges[i].map(n => g.index(actual.states[n]))), new Set(g.edges[j]))
      if (trial.solved(state)) continue
      const hint = trial.hint(state)
      assert(hint.text.trim())
      assert(actual.closer[i].includes(actual.index(hint.next)), trial.title + ' hint must advance one legal step')
    }
    assert(g.distance[0] > 0)
    // Distances and available choices per position form a quick repetition
    // check. The pattern is independent of labels, coordinates and color.
    const pattern = g.edges
      .map((moves, i) => [g.distance[i], ...moves.map(n => g.distance[n]).sort((a, b) => a - b)].join('.'))
      .sort()
      .join('|')
    if (index > 0) {
      const key = family + ':' + pattern
      assert(!signatures.has(key), 'Repeated decision pattern in ' + trial.title)
      signatures.add(key)
    }
    const routes = g.states.map(() => 0)
    for (const i of Array.from(g.states.keys()).sort((a, b) => g.distance[a] - g.distance[b])) {
      routes[i] = g.distance[i] === 0 ? 1 : g.closer[i].reduce((sum, n) => sum + routes[n], 0)
    }
    data.push({
      family: names[family],
      title: trial.title,
      paths: routes[0],
      layouts: actual.states.length,
      distance: g.distance,
      edges: g.edges,
      actions: g.edges.map((out, i) => out.map(n => trial.describe(g.states[i], g.states[n]))),
    })
  }
  assert(
    data.some(p => p.distance.filter(n => n === 0).length > 1),
    'Need a puzzle with multiple endings',
  )
  assert(
    data.some(p => Math.max(...p.distance) > p.distance[0]),
    'Need a recoverable detour',
  )
  console.table(
    data.map(p => ({
      puzzle: p.title,
      layouts: p.layouts,
      positions: p.distance.length,
      moves: p.distance[0],
      starts: p.edges[0].length,
      shortestPaths: p.paths,
      goals: p.distance.filter(v => v === 0).length,
    })),
  )
  console.log(
    'Verified every hint from ' +
      data.reduce((sum, p) => sum + p.layouts, 0) +
      ' reachable layouts, including alternative joins and detours.',
  )
  if (process.argv.includes('--report')) {
    const html = await readFile(new URL('./graph-report.html', import.meta.url), 'utf8')
    const source = await readFile(new URL('./graph-report.ts', import.meta.url), 'utf8')
    const { code } = await transformWithOxc(source, 'graph-report.ts')
    const report = html
      .replace(
        '<script type="module" src="./graph-report.ts"></script>',
        () => '<script type="module">' + code + '</script>',
      )
      .replace(
        /(<script id="data" type="application\/json">)\s*\[\]\s*/,
        (_, start: string) => start + JSON.stringify(data).replaceAll('<', '\\u003c'),
      )
    await mkdir('test-results', { recursive: true })
    await writeFile('test-results/Currents.html', report)
  }
} finally {
  await server.close()
}
