import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { story } from '../src/game/levels.ts'
import { readSave } from './browser.ts'

const url = process.env.WORDTIDE_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome' })
const subjects = ['signal-crossing', 'homeward-train', 'attic-motes', 'red-kite', 'falling-thread', 'beacon-sweep']
const sizes = [
  [390, 844],
  [320, 568],
  [1366, 840],
  [667, 375],
]
const key = 'wordtide.progress.1'
try {
  const page = await browser.newPage({ offline: url.startsWith('file:'), viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(10000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url)
  await page.locator('.board').waitFor()
  await page.waitForFunction(key => !!localStorage.getItem(key), key)
  const starting = await page.evaluate(readSave, key)
  // Reopen each completed board from a normal save. A player can return to
  // the sentence without replaying the puzzle or waiting for a celebration.
  for (const [chapter, subject] of subjects.entries()) {
    const current = chapter * 8 + 7
    const level = story[current]
    const save = {
      ...starting,
      current,
      solved: story.slice(0, current + 1).map((_, i) => i),
      games: { [current]: { board: level.solution, history: [] } },
    }
    await page.evaluate(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key, save })
    await page.reload()
    const art = page.locator(`.inlet[data-finale="${chapter + 1}"] .chapter-ending`)
    await art.waitFor()
    const action = art.locator('.' + subject)
    assert(await action.evaluate(el => el.getAnimations().length > 0), subject + ' did not animate')
    assert.equal(await page.locator('.paper-drift').count(), chapter === 5 ? 2 : 0)
    await page.locator('.board-shell.solved .board').click({ position: { x: 4, y: 4 } })
    await page.locator('.dialog.win').waitFor()
    assert.equal(await page.locator('.poem').getAttribute('aria-label'), level.line)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => !document.querySelector('.dialog.win')?.getAnimations({ subtree: true }).length)
    assert.equal(await art.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const horizon = await page.locator('.inlet').boundingBox()
      const primary = await page.locator('.win .primary').boundingBox()
      assert(horizon && primary)
      assert(primary.y + primary.height < horizon.y, subject + ' overlaps the action at ' + width)
      assert(
        await page
          .locator('.dialog.win')
          .evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
        subject + ' overflows at ' + width,
      )
      if (process.argv.includes('--preview'))
        await page.screenshot({ path: `test-results/ending-${chapter + 1}-${width}.png` })
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 390, height: 844 })
  }
  await page.evaluate(() => localStorage.setItem('wordtide.settings.1', JSON.stringify({ still: true })))
  await page.reload()
  const still = page.locator('.art.still .chapter-ending')
  await still.waitFor()
  assert.equal(await still.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  assert.deepEqual(errors, [])
  console.log(
    'All six chapter endings passed, including short screens, reduced motion and the background motion setting.',
  )
} finally {
  await browser.close()
}
