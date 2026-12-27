import type { SavedProgress } from '../src/game/progress.ts'
import type { Placement } from '../src/game/types.ts'
import { center, readSave, buttons, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium, type Locator } from 'playwright'

const target = new URL(
  process.env.WORDTIDE_URL || process.env.LETTERDRIFT_URL || new URL('../Wordtide.html', import.meta.url),
)
target.searchParams.set('variations', '1')
const url = target.href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })

async function play({ touch, firstMapOnly = false }: { touch: boolean; firstMapOnly?: boolean }) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 850 },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: touch ? 2 : 1,
    offline: url.startsWith('file:'),
  })
  page.setDefaultTimeout(10_000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const press = (el: Locator) => (touch ? el.tap() : el.click())
  const button = buttons(page)
  const save = () => page.evaluate(readSave, 'letterdrift.variations.1')
  const dialog = page.getByRole('dialog')
  const board = page.locator('.board')
  const cdp = touch && (await page.context().newCDPSession(page))

  async function open(id: number) {
    await press(page.locator(`[data-level="${id}"]`))
    await dialog.waitFor({ state: 'hidden' })
    await page.waitForFunction(
      id => (JSON.parse(localStorage.getItem('letterdrift.variations.1')!) as SavedProgress).current === id,
      id,
    )
  }
  async function letter(word: string, char: string) {
    return center(board.locator(`[data-word="${word}"] .tile`).nth(word.indexOf(char)))
  }
  async function join(word: string, char: string, anchor = 'TEN') {
    await board.evaluate(async el => {
      await Promise.allSettled(
        el
          .getAnimations({ subtree: true })
          .filter(a => a.effect?.getComputedTiming().iterations !== Infinity)
          .map(a => a.finished),
      )
    })
    const from = await letter(word, char)
    const to = await letter(anchor, char)
    if (touch) {
      const send = touchEvents(cdp)
      await send('touchStart', from)
      await send('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
      await send('touchMove', to)
      await send('touchEnd')
    } else {
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps: 6 })
      await page.mouse.up()
    }
  }

  await page.goto(url)
  await press(button('Mute sound'))
  await press(button('Levels'))
  // Use a fresh save to play the first map entirely by touch. The second
  // crossing depends on RING having rotated into the first one.
  if (firstMapOnly) {
    await open(7)
    await checkStars(0)
    await join('RING', 'R', 'FIRST')
    await checkStars(1)
    await join('ENDS', 'N', 'RING')
    await checkStars(2)
    await join('PICKS', 'S', 'FIRST')
    await checkStars(3)
    await dialog.waitFor()
    assert.equal(await dialog.locator('.poem').getAttribute('aria-label'), 'He picks up before the first ring ends.')
    assert.deepEqual((await save()).solved, [7])
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Touch-only first Star Map passed.')
    return
  }

  await open(5)
  await join('LOST', 'T')
  assert.equal(await dialog.count(), 0)
  await join('WHEN', 'E')
  await dialog.waitFor()
  assert.equal(await dialog.locator('.poem').getAttribute('aria-label'), 'We lost that kite when I was ten.')
  const water = await save()
  assert.deepEqual(water.solved, [5])
  // WHEN can cross TEN at either E or N. The alternate E crossing must
  // survive a drop and save without being moved into the original outline.
  const [lost, when, ten] = water.games[5].board
  const cell = (p: Placement, i: number) => [p.x + (p.vertical ? 0 : i), p.y + (p.vertical ? i : 0)]
  assert.deepEqual(cell(lost, 3), cell(ten, 0))
  assert.deepEqual(cell(when, 2), cell(ten, 1))

  await press(dialog.getByRole('button', { name: 'Levels', exact: true }))
  await press(button('Next chapter'))
  await open(11)
  await page.getByRole('heading', { name: 'Same Train', exact: true }).waitFor()
  const words = (await board.locator('.word').allTextContents()).map(text => text.replace(/[^A-Z]/g, ''))
  assert.deepEqual(words, ['TAKE', 'SAME', 'TRAIN', 'ENDS'])
  assert.equal(await page.locator('.star-point').count(), 3)

  async function checkStars(count: number) {
    await page.waitForFunction(n => document.querySelectorAll('.star-point.lit').length === n, count)
    if (count === 3) return
    assert.equal(await dialog.count(), 0)
    assert.equal(await page.locator('.victory-sky').count(), 0)
    assert.deepEqual((await save()).solved, firstMapOnly ? [] : [5], 'Star Map must wait for all three crossings')
  }
  async function placeHint() {
    await page.keyboard.press('h')
    await button('Place').waitFor()
    await page.keyboard.press('h')
    await button('Place').waitFor({ state: 'hidden' })
  }
  await checkStars(0)
  await join('TAKE', 'A', 'TRAIN')
  await checkStars(1)
  await press(button('Undo'))
  await checkStars(0)
  await placeHint()
  await checkStars(1)

  // A saved crossing should light up immediately when returning to the puzzle.
  await page.waitForFunction(
    () =>
      (JSON.parse(localStorage.getItem('letterdrift.variations.1')!) as SavedProgress).games[11]?.history.length === 1,
  )
  const partial = (await save()).games[11].board
  await page.reload()
  await checkStars(1)
  assert.deepEqual((await save()).games[11].board, partial)
  await placeHint()
  await checkStars(2)
  await placeHint()
  await checkStars(3)
  await dialog.waitFor()
  assert.equal(
    await dialog.locator('.poem').getAttribute('aria-label'),
    'We take seats at opposite ends of the same train.',
  )
  assert.deepEqual((await save()).solved, [5, 11])
  assert.deepEqual(errors, [])
  await page.close()
  console.log((touch ? 'Touch' : 'Mouse') + ' Open Water and Star Map passed.')
}

try {
  await play({ touch: true, firstMapOnly: true })
  await play({ touch: false })
  await play({ touch: true })
} finally {
  await browser.close()
}
