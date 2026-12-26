// Offline level design aid. Keep the player-facing game free of ratings.
import { directorsCut, story } from '../src/game/levels.ts'
import type { Level } from '../src/game/types.ts'
import { analyze } from '../src/game/rules.ts'
import { discoveries, storyGraph } from './story-graph.ts'

function report(name: string, levels: Level[]) {
  const seen = new Map<string, number>()
  const rows = levels.map((level, i) => {
    const { solutions, park, falseStarts, forks, shared, subtle, positions } = storyGraph(level)
    const { signature, single, safe, keep, deadEnds, doubleChecks } = discoveries(level)
    const previous = seen.get(signature)
    seen.set(signature, i + 1)
    return {
      '#': i + 1,
      puzzle: level.title,
      pieces: level.words.length,
      outlines: analyze(level, level.solution).groups.length,
      forks,
      shared,
      subtle,
      positions,
      single,
      safe,
      revisit: !keep,
      park,
      solutions,
      falseStarts,
      deadEnds,
      crossings: doubleChecks.join(', '),
      similar: previous ?? '',
    }
  })
  console.log(name)
  console.table(rows)
  console.log(
    [
      rows.filter(r => r.single).length + ' solvable with single choices',
      rows.filter(r => r.safe).length + ' safe in any order',
      rows.filter(r => r.revisit).length + ' requiring a fitted word to move',
      rows.filter(r => r.solutions > 1).length + ' with alternate solutions',
      seen.size + ' distinct decision trees',
      rows.filter(r => r.outlines > 1).length + ' split boards',
      rows.reduce((sum, r) => sum + r.subtle, 0) + ' wrong openings that leave a slot for every loose word',
    ].join(' · '),
  )
}
report('Story', story)
report('Director’s cut', directorsCut)
