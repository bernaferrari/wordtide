import { solve } from './solve-glass.ts'
import { windows } from '../src/gallery/glass.ts'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { buttons, center, touchEvents } from './browser.ts'
import { studies, brasil } from '../src/gallery/words.ts'
const browser = await chromium.launch({ channel: 'chrome' })
const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    offline: root.startsWith('file:'),
  })
  const errors: string[] = []
  page.on('pageerror', e => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.setDefaultTimeout(6000)
  const button = buttons(page)
  const touch = touchEvents(await page.context().newCDPSession(page))
  async function drag(a: string, b: string) {
    const x = await center(page.locator(a)),
      y = await center(page.locator(b))
    await touch('touchStart', x)
    await touch('touchMove', { x: (x.x + y.x) / 2, y: (x.y + y.y) / 2 })
    await touch('touchMove', y)
    await touch('touchEnd')
  }
  const open = async (path: string) => {
    await page.goto(root + '?' + path)
    await page.locator('h1').waitFor()
  }
  const cell = (i: number) => '[data-cell-id="' + i + '"]'
  const strip = (i: number) => '[data-strip="' + i + '"]'
  const at = (i: number) => '[data-at="' + i + '"]'
  await open('shores')
  await page.locator('.sh-book').tap()
  await page.getByRole('link', { name: 'Curiosities', exact: true }).tap()
  await page.getByRole('link', { name: 'A listening heart' }).tap()
  await drag(strip(0), cell(7))
  await button('Lift HEART').waitFor()
  await drag(strip(3), cell(7))
  assert.equal(await page.locator('.cg-join').count(), 3)
  await button('SHORE').tap()
  await page.locator(cell(0)).tap()
  await button('Lift SHORE').waitFor()
  const undo = await center(button('Undo'))
  await touch('touchStart', undo)
  await page.waitForTimeout(410)
  await touch('touchMove', { ...undo, x: undo.x - 30 })
  await page.locator('.rewind-track').waitFor()
  await touch('touchEnd')
  assert.equal(await page.locator('.seated').count(), 1)
  await page.reload()
  await button('Lift HEART').waitFor()
  await button('Restart').tap()
  await open('curiosities=6')
  await button('FLOW').tap()
  await button('WOLF').waitFor()
  await drag(strip(0), cell(studies[5].slots[0].path[1]))
  await button('Lift WOLF').waitFor()
  await open('glass=1')
  await drag(at(11), at(13))
  await page.locator('.cg-finish').waitFor()
  await open('glass=edit')
  await button('Test & share').tap()
  await page.locator(at(11)).tap()
  await page.locator(at(13)).tap()
  await page.locator('.cg-proof button').tap()
  const proof = await page.locator('.cg-proof input').inputValue()
  await open('glass=shared#' + proof.split('#').at(-1))
  await drag(at(11), at(13))
  await page.locator('.cg-finish').waitFor()
  await open('garden')
  await page.locator('.cg-daily').first().tap()
  await page.locator('.cg-play').waitFor()
  for (let i = 0; i < 10 && !(await page.locator('.cg-won').count()); i++) {
    await button('Hint').tap()
    await button('Place').tap()
  }
  await page.getByRole('link', { name: 'Continue' }).tap()
  await page.locator('.cg-days [aria-label*="words complete"]').waitFor()
  await open('classic')
  const letter = (word: string, n: number) => '[data-word="' + word + '"] [data-letter="' + n + '"]'
  await drag(letter('TIDE', 2), letter('DRIFT', 0))
  await page.locator('[data-word="TIDE"] .joined').waitFor()
  const tide = await center(page.locator(letter('TIDE', 0)))
  const drift = await center(page.locator(letter('DRIFT', 1)))
  const size = (await page.locator('.board').boundingBox())!.width / 9
  await touch('touchStart', tide)
  await page.waitForTimeout(430)
  assert.equal(await page.locator('.group-grab').count(), 2)
  await touch('touchMove', { x: tide.x - size, y: tide.y })
  await touch('touchEnd')
  await page.waitForTimeout(270)
  const shifted = await center(page.locator(letter('DRIFT', 1)))
  assert(Math.abs(shifted.x - drift.x + size) < 1, 'Cluster should move by one column')
  await button('Undo').tap()
  assert(Math.abs((await center(page.locator(letter('DRIFT', 1)))).x - drift.x) < 1)
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const saved = JSON.parse(localStorage.getItem(key)!)
    saved.solved = [0, 1, 2, 3, 4, 5, 6, 7]
    localStorage.setItem(key, JSON.stringify(saved))
  })
  await open('curiosities')
  await page.locator('.cg-night-link').tap()
  await page.locator('.cg-night').waitFor()
  await button('Hint').tap()
  await button('Place').tap()
  assert.equal(await page.locator('.seated').count(), 1)
  await open('classic&create')
  await page.getByRole('dialog').waitFor()
  console.log('Verified touch stacking, rewind, saved games, flips, drag mixing, editor proof, garden and composer.')
  for (const [i, s] of [...studies, ...brasil].entries()) {
    const pt = i >= studies.length
    await open('curiosities=' + (pt ? i + 1 - studies.length + '&lang=pt' : i + 1))
    await button(pt ? 'Recomeçar' : 'Restart').tap()
    for (let j = 0; j < s.words.length; j++) {
      await button(pt ? 'Dica' : 'Hint').tap()
      await button(pt ? 'Aplicar' : 'Place').tap()
    }
    assert.equal(await page.locator('blockquote').textContent(), s.line)
    if (i === 0) {
      const download = page.waitForEvent('download')
      await button('Poster').click()
      assert.equal((await download).suggestedFilename(), s.title + '.png')
    }
  }
  for (const [i, pane] of windows.entries()) {
    await open('glass=' + (i + 1))
    await button('Restart').tap()
    const moves = solve(pane.start)!
    for (const [from, to] of moves) {
      await page.locator(at(from)).tap()
      await page.locator(at(to)).tap()
    }
    await page.locator('.cg-finish').waitFor()
  }
  console.log('All 18 Tideglass windows solved by touch.')
  assert.deepEqual(errors, [])
  console.log('All 40 word rewards and PNG export work.')
} finally {
  await browser.close()
}
