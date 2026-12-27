import type { SavedProgress } from '../src/game/progress.ts'
import type { Pos } from '../src/game/types.ts'
import { readSave, buttons, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { levels, reading } from '../src/game/levels.ts'
import { cells } from '../src/game/rules.ts'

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
  [13, [0, 1, 2, 3]],
  [14, [4, 3, 1, 2]],
  [16, [1, 3, 0]],
  [18, [1, 2, 3, 0]],
  [19, ['SIX', 'TIN', 2]],
  [20, [0, 1, 3, 2]],
  [21, [1, 0, 3]],
  [22, [3, 2, 1, 5], [0, 3, 2, 1, 4, 5]],
  [23, ['FIGHT', 0, 1, 2]],
  [24, [2, 1, 4, 3]],
  [25, [0, 1, 2]],
  [26, [3, 0, 2, 1]],
  [27, ['SORRY', 2, 0, 3]],
  [28, ['SORRY', 2, 3, 0]],
  [29, [2]],
  [31, [2, 3, 0, 1]],
  [32, [4, 5, 0, 1], [0, 1, 2, 3, 5, 4]],
  [33, ['KITE', 'FEET', 2]],
  [34, [3, 0, 1, 2]],
  [35, [4, 3, 2, 1, 0]],
  [36, [1, 2, 0, 3]],
  [37, [{ index: 0, x: 2, y: 9 }, 4, 0, 1, 2, 3]],
  [38, [1, 'PAPER', 2, 0, 3]],
  [39, [3, 2, 0, 4, 1], [0, 1, 3, 4, 2, 5]],
  [39, [2, 4, 1, 3, 0], [0, 1, 4, 3, 2, 5]],
  [40, [2, 4, 5, 1, 3]],
  [41, [5, 4, 2, 3, 6], [0, 1, 2, 3, 5, 4, 6]],
  [42, [1, 3, 2, 0]],
  [43, [3, 4, 1, 0, 2]],
  [44, [1, 2, 4, 0]],
  [45, [{ index: 0, x: 1, y: 10 }, 1, 2, 0, 3, 4]],
  [46, [2, 3, 0, 1, 4, 5], [2, 1, 0, 3, 4, 5]],
  [47, [1, 4, 6, 2, 3, 5, 7]],
  [48, [1, 0, 2, 5, 3, 4, 6]],
]
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: true,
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
  await page.goto(new URL('../Wordtide.html', import.meta.url).href)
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
  await page.evaluate(save => {
    localStorage.setItem('wordtide.progress.1', JSON.stringify({ ...save, edition: 'higher', current: 27 }))
  }, original)
  await page.reload()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('wordtide.progress.1')!).edition === 'handoffs')
  const upgraded = await page.evaluate(readSave, 'wordtide.progress.1')
  assert.deepEqual(upgraded.solved, original.solved)
  assert.deepEqual(upgraded.readings, original.readings)
  for (const n of [6, 13, 14, 20, 21, 28, 35, 36]) {
    assert(original.games[n - 1])
    assert(!upgraded.games[n - 1])
  }
  assert.deepEqual(upgraded.games[26], original.games[26])
  await page.evaluate(save => localStorage.setItem('wordtide.progress.1', JSON.stringify(save)), original)

  // Check the older story revisions separately.
  const before = await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    save.edition = 'two-letters'
    save.current = 38
    localStorage.setItem(key, JSON.stringify(save))
    return save
  })
  await page.reload()
  await page.waitForFunction(
    () => (JSON.parse(localStorage.getItem('wordtide.progress.1')!) as SavedProgress).edition !== 'two-letters',
  )
  const after = await page.evaluate(readSave, 'wordtide.progress.1')
  assert.deepEqual(after.solved, before.solved)
  assert.deepEqual(after.readings, before.readings)
  assert.deepEqual(after.games[46], before.games[46])
  for (const n of [7, 14, 22, 32, 39, 41, 46]) {
    assert(before.games[n - 1])
    assert(!after.games[n - 1])
  }
  // Keep Dawn even though its opening changed. Breakfast has new words.
  const previous = await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    save.edition = 'paper-boats'
    localStorage.setItem(key, JSON.stringify(save))
    return save
  })
  await page.reload()
  await page.waitForFunction(
    () => (JSON.parse(localStorage.getItem('wordtide.progress.1')!) as SavedProgress).edition !== 'paper-boats',
  )
  const updated = await page.evaluate(readSave, 'wordtide.progress.1')
  assert(previous.games[41] && previous.games[42])
  assert.deepEqual(updated.games[41], previous.games[41])
  assert(!updated.games[42])
  assert.deepEqual(updated.solved, previous.solved)
  // A save from the earlier edition keeps an unchanged game and
  // journal entries. Positions on a replaced outline should be redealt.
  const prior = await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    save.edition = 'letters'
    save.current = 15
    localStorage.setItem(key, JSON.stringify(save))
    return save
  })
  await page.reload()
  await page.waitForFunction(
    () => (JSON.parse(localStorage.getItem('wordtide.progress.1')!) as SavedProgress).edition !== 'letters',
  )
  const current = await page.evaluate(readSave, 'wordtide.progress.1')
  assert.deepEqual(current.games[18], prior.games[18])
  assert(!current.games[15])
  assert.deepEqual(current.solved, prior.solved)
  assert.equal(current.sound, false)
  await btn('Hint').tap()
  await btn('Highlight').tap()
  await btn('Preview').tap()
  assert.equal(await page.locator('.guidance').textContent(), 'KEY crosses BENEATH at E.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
