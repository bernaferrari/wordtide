import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons, readSave, touchEvents } from './browser.ts'
import { story, otherReadings } from '../src/game/levels.ts'
import { days } from '../src/game/daily.ts'
import { getHint } from '../src/game/hints.ts'
import { analyze, canPlace, samePlacement, slotMoves } from '../src/game/rules.ts'
import { anotherLine } from '../src/game/opening.ts'
import { otherLine } from '../src/game/otherLine.ts'
import { bookLevels } from '../src/books/index.ts'
import { books } from '../src/books/catalog.ts'
import type { SavedProgress } from '../src/game/progress.ts'
import type { Level } from '../src/game/types.ts'

// Either reading can be the player's first. After lifting the pair, both
// finishes stay playable, but a hint should always lead to the missing one.
for (const { level, reverse } of [...days, ...story.map((level, id) => ({ level, reverse: otherReadings[id] }))]) {
  if (!reverse) continue
  assert(anotherLine[level.title], level.title)
  for (const previous of [level, reverse]) {
    const target: Level = previous === level ? reverse : level
    const retry = otherLine(target, previous)
    const lifted = retry.words.map((_, i) => i).filter(i => !samePlacement(retry.start[i], previous.solution[i]))
    assert.equal(lifted.length, 2, level.title)
    assert(
      retry.start.every((p, i) => canPlace(retry, retry.start, i, p)),
      level.title,
    )
    assert(analyze(retry, previous.solution).won && analyze(retry, target.solution).won)
    for (const i of lifted) {
      assert(retry.start[i].y >= 9)
      for (const goal of [previous, target])
        assert(slotMoves(retry, retry.start, i).some(m => samePlacement(m.to, goal.solution[i])))
    }
    // Try one familiar placement, then the more subtle case where both
    // words are back in the old slots and a third piece is in the tray.
    for (const i of retry.words.keys()) {
      if (retry.fixed.includes(i)) continue
      let board = lifted.includes(i)
        ? retry.start.with(i, previous.solution[i])
        : previous.solution.with(i, { x: 0, y: 10, vertical: false })
      for (let n = 0; n < (lifted.includes(i) ? 2 : 4); n++) {
        const move = getHint(retry, board)
        assert(move && canPlace(retry, board, move.index, move.to), level.title)
        assert(move.index === i || lifted.includes(move.index), level.title)
        board = board.with(move.index, move.to)
      }
      assert.deepEqual(board, target.solution, level.title)
    }
  }
}

const url = new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    offline: true,
    reducedMotion: 'reduce',
  })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(6000)
  const btn = buttons(page)
  const guidance = page.locator('.guidance')
  const pair = page.locator('.focus-pair')
  const target = page.locator('.suggestion')
  const key = 'wordtide.progress.1'
  const capture = async (name: string) => {
    if (process.argv.includes('--preview')) await page.screenshot({ path: 'test-results/hint-' + name + '.png' })
  }
  const write = async (save: SavedProgress, storage = key) => {
    await page.evaluate(({ storage, save }) => localStorage.setItem(storage, JSON.stringify(save)), { storage, save })
    await page.reload()
    await page.locator('.board').waitFor()
  }
  await page.goto(url + '?classic')
  await btn('Mute sound').tap()
  const initial = await page.evaluate(readSave, key)
  await btn('Hint').tap()
  await btn('Place').waitFor()
  await btn('Cancel').tap()
  assert.equal(await target.count(), 0)
  const scene = (n: number) => write({ ...initial, current: n - 1 })
  await scene(3)
  await btn('Hint').tap()
  assert.match(await guidance.innerText(), /Which word has a T/i)
  assert.equal(await target.count(), 0)
  assert.equal(await pair.count(), 0)
  await btn('Highlight').tap()
  assert.deepEqual(await pair.allTextContents(), ['T', 'T'])
  assert.equal(await target.count(), 0)
  await capture('pair')
  await btn('Preview').tap()
  await btn('Place NOTE here').waitFor()
  assert.equal(await pair.count(), 0)
  assert.deepEqual((await page.evaluate(readSave, key)).games, {})
  await page.keyboard.press('Escape')
  await btn('Hint').waitFor()

  // The horizontal NOTE's T sits on the future N. A ghost must never
  // silently reuse the wrong letter of the word that's leaving.
  const send = touchEvents(await page.context().newCDPSession(page))
  const grid = await page.locator('.board').boundingBox()
  assert(grid)
  const at = (x: number, y: number) => ({
    x: grid.x + ((x + 0.5) * grid.width) / 9,
    y: grid.y + ((y + 0.5) * grid.width) / 9,
  })
  await btn('Hint').tap()
  await send('touchStart', at(1, 0))
  await send('touchMove', at(2, 1))
  await send('touchMove', at(3, 3))
  await send('touchEnd')
  await btn('Undo').waitFor()
  assert.deepEqual((await page.evaluate(readSave, key)).games[2].board[1], story[2].solution[2])
  await page.keyboard.press('Shift+h')
  await btn('Place NOTE here').waitFor()
  assert.deepEqual(await target.locator('.ghost').allTextContents(), ['N', 'O', '', 'E'])
  assert.equal(await target.locator('.existing').count(), 1)
  assert.equal(await page.locator('.vacating .face').evaluate(node => getComputedStyle(node).opacity), '0')
  await capture('turn')
  await page.keyboard.press('h')
  await btn('Hint').waitFor()
  assert.deepEqual((await page.evaluate(readSave, key)).games[2].board[1], story[2].solution[1])

  await scene(4)
  await page.keyboard.press('h')
  assert.match(await guidance.innerText(), /DATED and THREE share/i)
  await page.keyboard.press('h')
  await page.keyboard.press('h')
  await btn(/^Place .+ here$/).waitFor()
  await btn('Cancel').tap()
  assert.deepEqual((await page.evaluate(readSave, key)).games, {})
  await scene(29)
  await btn('Hint').tap()
  assert.match(await guidance.innerText(), /two halves/i)
  await btn('Highlight').tap()
  assert.deepEqual((await pair.allTextContents()).sort(), ['C', 'C', 'S', 'S'])
  await capture('bridge')
  await btn('Preview').tap()
  await btn('Place').tap()
  await page.locator('.dialog.win').waitFor()
  assert.deepEqual((await page.evaluate(readSave, key)).solved, [28])
  assert(await btn('Next level').evaluate(el => el === document.activeElement))
  await page.keyboard.press('Enter')
  await page.getByRole('heading', { name: 'Eleven Fifty' }).waitFor()
  await write({ ...initial, current: 5, solved: [5], readings: [[], [], [], [], [], [0]] })
  assert.doesNotMatch(await guidance.innerText(), /LOST|LAST/i)
  await btn('Hint').tap()
  assert.match(await guidance.innerText(), /LOST and LAST/i)

  await page.setViewportSize({ width: 568, height: 320 })
  // Three words that each hold the next one's place, partway through play.
  const crowded = [
    { x: 1, y: 4, vertical: false },
    { x: 1, y: 6, vertical: false },
    { x: 7, y: 0, vertical: true },
    { x: 0, y: 0, vertical: false },
    { x: 1, y: 8, vertical: false },
  ]
  await write({ ...initial, current: 44, games: { 44: { board: crowded, history: [crowded] } } })
  await btn('Hint').tap()
  await btn('Highlight').tap()
  assert.match(await guidance.innerText(), /sliding THREE/i)
  await btn('Preview').tap()
  assert.match(await guidance.innerText(), /set THREE aside/i)
  await capture('aside')
  await btn('Place').tap()
  await btn('Undo').tap()
  assert.deepEqual((await page.evaluate(readSave, key)).games[44].board, crowded)

  const games = Object.fromEntries(
    [2, 3, 5, 7, 26, 28].map(i => [i, { board: story[i].start, history: [story[i].start] }]),
  )
  await write({ ...initial, edition: 'crossings', current: 3, solved: [0, 1, 5], games })
  const updated = await page.evaluate(readSave, key)
  assert.deepEqual(Object.keys(updated.games), ['2'])
  assert.deepEqual(updated.solved, [0, 1, 5])
  assert.deepEqual(updated.readings?.[5], [0])
  assert.equal(updated.sound, false)

  await page.setViewportSize({ width: 320, height: 568 })
  for (const id of ['genesis-pt', 'genesis']) {
    const book = books.find(b => b.id === id)!
    const pt = book.language === 'pt-BR'
    const storage = 'wordtide.book.' + id + '.1'
    await page.goto(url + '?book=' + id)
    await page.waitForFunction(k => !!localStorage.getItem(k), storage)
    await write({ ...(await page.evaluate(readSave, storage)), current: 2 }, storage)
    await page.getByRole('heading', { name: bookLevels(book)[2].title, exact: true }).waitFor()
    await btn(pt ? 'Dica' : 'Hint').tap()
    assert.match(await guidance.innerText(), /\?$/)
    await btn(pt ? 'Realçar' : 'Highlight').tap()
    assert.equal(await target.count(), 0)
    await capture(id)
    await btn(pt ? 'Mostrar' : 'Preview').tap()
    await target.waitFor()
    await btn(pt ? 'Colocar' : 'Place').tap()
    assert.equal((await page.evaluate(readSave, storage)).games[2].history.length, 1)
  }
  await page.goto(url + '?daily=2-tue')
  await btn('Hint').tap()
  await btn('Highlight').tap()
  await btn('Preview').tap()
  await btn('Cancel').tap()
  assert.equal(await target.count(), 0)
  assert.deepEqual(errors, [])
  console.log('Guidance, letters, overlapping previews, bridges, parking, save upgrades, books and daily hints passed.')
} finally {
  await browser.close()
}
