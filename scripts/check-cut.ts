import { buttons, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { directorsCut, otherReadings } from '../src/game/levels.ts'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    isMobile: true,
    offline: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(6500)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const button = buttons(page)
  const click = (name: string | RegExp) => button(name).tap()
  const session = await page.context().newCDPSession(page)
  const url = new URL('../Wordtide.html', import.meta.url)
  await page.goto(url.href)
  await click('Mute sound')
  const regular = () => page.evaluate(() => localStorage.getItem('wordtide.progress.1'))
  const original = await regular()
  await page.goto(url.href + '?cut')
  await click('Mute sound')
  await click('Wordtide menu')
  assert.equal(await page.locator('[data-level]').count(), 4)
  assert.equal(await page.locator('.chapter-dots button').count(), 3)
  await click('Close')
  for (const [id, level] of directorsCut.entries()) {
    await page.getByRole('heading', { name: level.title, exact: true }).waitFor()
    const grid = await page.locator('.board').boundingBox()
    assert(grid)
    const send = touchEvents(session)
    const touch = (type: 'touchStart' | 'touchMove', x: number, y: number) =>
      send(type, { x: grid.x + ((x + 0.5) * grid.width) / 9, y: grid.y + ((y + 0.5) * grid.height) / 9 })
    const slide = async (x: number, y: number, u: number, v: number) => {
      await touch('touchStart', x, y)
      await touch('touchMove', u, v)
      await send('touchEnd')
    }
    if (process.argv.includes('--preview'))
      await page.screenshot({ path: 'test-results/cut-' + (id + 1) + '.jpg', quality: 90 })
    if (id === 2) {
      // After the tutorial both seats for YEARS stay visible, even
      // when the word snaps into one of them. Cancelling clears both.
      await touch('touchStart', 8, 6)
      await page.locator('.slots rect').nth(1).waitFor()
      await touch('touchMove', 2, 5)
      await page.locator('.word.moving.snapped').waitFor()
      assert.equal(await page.locator('.slots rect').count(), 2)
      await page.keyboard.press('Escape')
      await send('touchEnd')
      await page.locator('.slots rect').first().waitFor({ state: 'detached' })
      assert.equal(await page.locator('.length-match, .exchangeable').count(), 0)
    }
    if (id === 0 || id === 2) {
      await touch('touchStart', 0, 0)
      await page.locator('.slots rect').waitFor()
      await touch('touchMove', 2, id === 0 ? 2 : 3)
      await page.locator('.word.moving.snapped').waitFor()
      assert.equal(await page.locator('.slots rect').count(), 1)
      await send('touchEnd')
    }
    if (id === 3) {
      // TAKE in the other seat. Hints should respect this reading.
      await slide(1, 0, 6, 1)
      await page.locator('[data-word="TAKE"][aria-label*="down from row 2, column 7"]').waitFor()
    }
    if (id === 6) await slide(5, 0, 4, 4)
    if (id === 7) {
      await slide(8, 6, 3, 4)
      await click('Hint')
      await click('Highlight')
      await click('Preview')
      assert.match((await page.locator('.guidance').textContent()) ?? '', /BEACH.*REACH/)
      await click('Cancel')
      // Slide BEACH clear, restore the shared C the other way around.
      await slide(5, 2, 7, 2)
      await page.locator('[data-word="BEACH"][aria-label*="down from row 3, column 8"]').waitFor()
      await slide(2, 5, 5, 2)
      await slide(7, 2, 2, 5)
      await slide(0, 0, 2, 2)
    }
    if (id === 6 || id === 7) await page.locator('.board-shell.solved').waitFor()
    for (let step = 0; step <= level.words.length && !(await page.locator('.board-shell.solved').count()); step++) {
      await page.keyboard.press('Shift+h')
      await button('Place').waitFor()
      await page.keyboard.press('h')
    }
    await page.getByRole('dialog').waitFor()
    assert.equal(
      await page.locator('.poem').getAttribute('aria-label'),
      id === 3 ? otherReadings[11]!.line : level.line,
    )
    if (id === 3)
      assert.equal(await page.locator('[data-word="TAKE"][aria-label*="down from row 2, column 7"]').count(), 1)
    console.log('Solved', level.title)
    if (id < directorsCut.length - 1) await click((id + 1) % 4 ? 'Next level' : 'Next chapter')
  }
  await button('Read the story').waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'First Light Again' }).waitFor()
  assert.equal(await regular(), original)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
