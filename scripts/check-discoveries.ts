import type { SavedProgress } from '../src/game/progress.ts'
import type { Pos } from '../src/game/types.ts'
import { readSave, buttons, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { levels, reading } from '../src/game/levels.ts'
import { cells, samePlacement } from '../src/game/rules.ts'

// Rehearse the intended discoveries with no hints, help, or automatic moves.
// A number is a drag into a slot. A word is a tap, away from its pivot.
type Step = number | string | (Pos & { index: number })
const routes: [level: number, steps: Step[], slots?: number[]][] = [
  [4, [2, 1, 0]],
  [5, ['RED', 'TWELVE']],
  [5, ['TWELVE', 'RED']],
  [6, [2, 1, 0], [1, 0, 2, 3]],
  [7, [3, 1, 2]],
  [8, [0, 3, 2]],
  [10, [2, 0, 1]],
  [11, [2, 0, 1]],
  [12, [0, 1, 3]],
  [13, [0, 1, 2, 4]],
  [14, [4, 3, 1, 2]],
  [15, [1, 2, 0, 3], [3, 1, 2, 0]],
  [16, [1, 2, 0, 3, 4]],
  [17, [2, 4, 0, 3, 1]],
  [18, [1, 2, 3, 0]],
  [19, [0, 1, 2, 3]],
  [20, [0, 1, 3, 2]],
  [21, [1, 2, 0, 3]],
  [22, [3, 2, 1, 4, 5], [0, 3, 2, 1, 4, 5]],
  [23, [0, 1, 2, 3, 4]],
  [24, [3, 2, 0, 4, 1]],
  [25, [2, 1, 0, 4, 3]],
  [26, [2, 4, 3, 0, 1]],
  [27, [0, 1, 2, 3, 4]],
  [28, [0, 1, 2, 3, 4]],
  [29, [2]],
  [31, [0, 1, 2, 3]],
  [32, [4, 5, 0, 1, 3], [0, 1, 2, 3, 5, 4]],
  [33, ['KITE', 3, 2, 4]],
  [34, [3, 0, 4, 1, 2]],
  [35, [4, 3, 2, 1, 0]],
  [36, [1, 2, 0, 3]],
  [37, [{ index: 0, x: 2, y: 9 }, 4, 0, 1, 2, 3]],
  [38, [0, 1, 2, 3, 4, 5]],
  [39, [3, 2, 0, 4, 1], [0, 1, 3, 4, 2, 5]],
  [39, [2, 4, 1, 3, 0], [0, 1, 4, 3, 2, 5]],
  [40, [1, 2, 3, 4, 5]],
  [41, [5, 4, 2, 3, 6], [0, 1, 2, 3, 5, 4, 6]],
  [42, [1, 3, 2, 0]],
  [43, [1, 0, 4, 2, 5]],
  [44, [5, 0, 1, 2, 3, 4]],
  [45, [0, 1, 2, 3, 4]],
  [46, [2, 3, 0, 1, 4, 5], [2, 1, 0, 3, 4, 5]],
  [47, [1, 4, 6, 2, 3, 5, 7]],
  [48, [1, 0, 2, 5, 3, 4, 6]],
]
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: !process.env.WORDTIDE_URL,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(6000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const cdp = await page.context().newCDPSession(page)
  const send = touchEvents(cdp)
  const btn = buttons(page)
  const capture = async (name: string | number) => {
    if (process.argv.includes('--preview'))
      await page.screenshot({ path: 'test-results/story-' + name + '.jpg', quality: 94 })
  }
  await page.goto((process.env.WORDTIDE_URL ?? new URL('../Wordtide.html', import.meta.url).href) + '?classic')
  await btn('Mute sound').tap()
  let chapter = 0
  for (const [number, route, slots] of routes) {
    const original = levels[number - 1]
    const level = slots ? { ...original, solution: slots.map(i => original.solution[i]) } : original
    await btn('Levels').tap()
    while (chapter < Math.floor((number - 1) / 8)) {
      await btn('Next chapter').tap()
      chapter++
    }
    await page.locator('[data-level="' + (number - 1) + '"]').tap()
    await page.getByRole('heading', { name: level.title, exact: true }).waitFor()
    assert.equal(await page.locator('.guidance').textContent(), '')
    await capture(number)
    const grid = await page.locator('.board').boundingBox()
    assert(grid)
    const at = ({ x, y }: Pos) => ({
      x: grid.x + ((x + 0.5) * grid.width) / 9,
      y: grid.y + ((y + 0.5) * grid.height) / 9,
    })
    const board = level.start.slice()
    for (const step of route) {
      const park = typeof step === 'object'
      const i = park ? step.index : typeof step === 'number' ? step : level.words.indexOf(step)
      const to = park ? { x: step.x, y: step.y, vertical: board[i].vertical } : level.solution[i]
      // Some words are dealt where they already belong.
      if (samePlacement(board[i], to)) continue
      const word = level.words[i]
      const piece = page.locator('[data-word="' + word + '"]')
      const a = cells(word, board[i]),
        b = cells(word, to)
      if (typeof step === 'string') {
        const away = a.findIndex((c, k) => c.x !== b[k].x || c.y !== b[k].y)
        await piece.locator('.tile').nth(away).tap()
      } else {
        // Prefer a free letter at both ends. In High Water, the middle
        // E of SEE already crosses ONE. Both exposed ends must land on
        // crossings, so drag one onto its matching letter.
        const exposed = (_: Pos, k: number) =>
          board.every((p, j) => j === i || !cells(level.words[j], p).some(q => q.x === a[k].x && q.y === a[k].y))
        const free = b.findIndex(
          (c, k) =>
            exposed(c, k) &&
            level.solution.every((p, j) => j === i || !cells(level.words[j], p).some(d => c.x === d.x && c.y === d.y)),
        )
        const grip = free < 0 ? a.findIndex(exposed) : free
        assert(grip >= 0, 'No exposed letter to pick up in ' + word)
        const start = at(a[grip]),
          end = at(b[grip])
        await send('touchStart', start)
        await send('touchMove', { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })
        await send('touchMove', end)
        await send('touchEnd')
      }
      await page.waitForFunction(
        ({ index, levelId, to }) => {
          const p = (JSON.parse(localStorage.getItem('wordtide.progress.1')!) as SavedProgress).games[levelId]?.board[
            index
          ]
          return p && p.x === to.x && p.y === to.y && p.vertical === to.vertical
        },
        { index: i, levelId: number - 1, to },
      )
      board[i] = to
      if (number === 48 && i === 2) await capture('echo')
    }
    await page.getByRole('dialog').waitFor()
    assert.equal(await page.locator('.poem').getAttribute('aria-label'), reading(number - 1, board).line)
    assert.equal(await page.locator('.paper-drift').count(), number === 48 ? 2 : 0)
    await capture(number + '-won')
    console.log('Solved', number, level.title)
    await btn('Close').tap()
  }
  // The story player's previous save can contain coordinates from the old
  // outline. Keep their journal, completed IDs and unrelated undo stacks.
  const original = await page.evaluate(readSave, 'wordtide.progress.1')
  async function upgrade(edition: string, current: number, changed: number[], kept: number[]) {
    await page.evaluate(save => localStorage.setItem('wordtide.progress.1', JSON.stringify(save)), {
      ...original,
      edition,
      current,
    })
    await page.reload()
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('wordtide.progress.1')!).edition === 'crosswinds')
    const result = await page.evaluate(readSave, 'wordtide.progress.1')
    assert.deepEqual(result.solved, original.solved)
    assert.deepEqual(result.readings, original.readings)
    assert.equal(result.sound, false)
    for (const n of changed) {
      assert(original.games[n - 1])
      assert(!result.games[n - 1], edition + ' must redeal scene ' + n)
    }
    for (const n of kept) {
      assert(original.games[n - 1])
      assert.deepEqual(result.games[n - 1], original.games[n - 1], edition + ' lost scene ' + n)
    }
  }
  await upgrade(
    'handoffs',
    27,
    [13, 15, 16, 17, 19, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33, 34, 38, 40, 43, 44],
    [6, 14, 18, 20, 29, 35, 36, 37, 39, 41, 42, 45, 46, 47, 48],
  )
  await upgrade('higher', 27, [6, 13, 14, 20, 21, 28, 35, 36], [29])
  await upgrade('two-letters', 38, [7, 14, 22, 32, 39, 41, 46], [47])
  await upgrade('paper-boats', 38, [43], [42])
  await upgrade('letters', 15, [16], [12])
  await btn('Hint').tap()
  await btn('Highlight').tap()
  await btn('Preview').tap()
  assert.match((await page.locator('.guidance').textContent()) ?? '', /BENEATH/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
