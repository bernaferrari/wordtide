import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { levels } from '../src/game/levels.ts'
import { cells } from '../src/game/rules.ts'

// Rehearse the intended discoveries with no hints, help, or automatic moves.
// A number is a drag into a slot. A word is a tap, away from its pivot.
const routes = [
  [5, ['RED', 'TWELVE']],
  [5, ['TWELVE', 'RED']],
  [11, [2, 0, 1]],
  [16, [1, 3, 0]],
  [19, ['SIX', 'TIN', 2]],
  [20, [0, 2, 3]],
  [21, [1, 0, 3]],
  [22, [3, 2, 1, 0]],
  [23, ['FIGHT', 0, 1, 2]],
  [25, [0, 1, 2]],
  [29, [3, 4, 2]],
  [31, [2, 3, 0, 1]],
  [33, ['KITE', 'FEET', 2]],
  [34, [3, 0, 1, 2]],
  [36, [1, 2, 0, 3]],
  [38, [1, 'PAPER', 2, 0, 3]],
  [39, [2, 3, 4, 1]],
  [42, [1, 3, 2, 0]],
  [43, [3, 4, 1, 0, 2]],
  [44, [1, 2, 4, 0]],
  [46, [2, 3, 0, 1]],
  [47, [1, 0, 2, 3, 5]],
  [48, [1, 0, 2, 5, 3, 4]],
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
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const cdp = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const btn = name => page.getByRole('button', { name, exact: true })
  const capture = async name => {
    if (process.argv.includes('--preview'))
      await page.screenshot({ path: 'test-results/story-' + name + '.jpg', quality: 94 })
  }
  await page.goto(new URL('../Wordtide.html', import.meta.url).href)
  await btn('Mute sound').tap()
  let chapter = 0
  for (const [number, route] of routes) {
    const level = levels[number - 1]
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
    const at = ({ x, y }) => ({ x: grid.x + ((x + 0.5) * grid.width) / 9, y: grid.y + ((y + 0.5) * grid.height) / 9 })
    for (const step of route) {
      const i = typeof step === 'number' ? step : level.words.indexOf(step)
      const word = level.words[i]
      const piece = page.locator('[data-word="' + word + '"]')
      const a = cells(word, level.start[i]),
        b = cells(word, level.solution[i])
      if (typeof step === 'string') {
        const away = a.findIndex((c, k) => c.x !== b[k].x || c.y !== b[k].y)
        await piece.locator('.tile').nth(away).tap()
      } else {
        const grip = b.findIndex(c =>
          level.solution.every((p, j) => j === i || !cells(level.words[j], p).some(d => c.x === d.x && c.y === d.y)),
        )
        const start = at(a[grip]),
          end = at(b[grip])
        await send('touchStart', start)
        await send('touchMove', { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })
        await send('touchMove', end)
        await send('touchEnd')
      }
      await page.waitForFunction(
        ({ index, levelId, to }) => {
          const p = JSON.parse(localStorage.getItem('wordtide.progress.1')).games[levelId]?.board[index]
          return p && p.x === to.x && p.y === to.y && p.vertical === to.vertical
        },
        { index: i, levelId: number - 1, to: level.solution[i] },
      )
      if (number === 48 && i === 2) await capture('echo')
    }
    await page.getByRole('dialog').waitFor()
    assert.equal(await page.locator('.poem').getAttribute('aria-label'), level.line)
    assert.equal(await page.locator('.paper-drift').count(), number === 48 ? 2 : 0)
    await capture(number + '-won')
    console.log('Solved', number, level.title)
    await btn('Close').tap()
  }
  // Keep Dawn even though its opening changed. Breakfast has new words.
  const previous = await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save = JSON.parse(localStorage.getItem(key))
    save.edition = 'paper-boats'
    localStorage.setItem(key, JSON.stringify(save))
    return save
  })
  await page.reload()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('wordtide.progress.1')).edition !== 'paper-boats')
  const updated = await page.evaluate(() => JSON.parse(localStorage.getItem('wordtide.progress.1')))
  assert(previous.games[41] && previous.games[42])
  assert.deepEqual(updated.games[41], previous.games[41])
  assert(!updated.games[42])
  assert.deepEqual(updated.solved, previous.solved)
  // A save from the earlier edition keeps an unchanged game and
  // journal entries. Positions on a replaced outline should be redealt.
  const prior = await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save = JSON.parse(localStorage.getItem(key))
    save.edition = 'letters'
    save.current = 15
    localStorage.setItem(key, JSON.stringify(save))
    return save
  })
  await page.reload()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('wordtide.progress.1')).edition !== 'letters')
  const current = await page.evaluate(() => JSON.parse(localStorage.getItem('wordtide.progress.1')))
  assert.deepEqual(current.games[18], prior.games[18])
  assert(!current.games[15])
  assert.deepEqual(current.solved, prior.solved)
  assert.equal(current.sound, false)
  await btn('Hint').tap()
  assert.equal(await page.locator('.guidance').textContent(), 'KEY crosses BENEATH at E.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
