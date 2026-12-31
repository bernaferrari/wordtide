import type { Level } from '../src/game/types.ts'
import { buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { chapters, levels, otherReadings } from '../src/game/levels.ts'
import { postscript } from '../src/game/postscripts.ts'

// Play the single-file build without a server. A second, narrower pass
// through the journal verifies every collected line after a reload.
const browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    offline: true,
  })
  page.setDefaultTimeout(45_000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const button = buttons(page)
  const click = (name: string | RegExp) => button(name).click()
  const dialog = page.getByRole('dialog')
  await page.goto(new URL('../Wordtide.html?classic', import.meta.url).href)
  assert.match((await page.title()) ?? '', /^Wordtide\b/)
  assert.equal(await page.locator('.brand').textContent(), 'Wordtide')
  assert(await page.locator('.brand img').evaluate(img => img instanceof HTMLImageElement && img.naturalWidth > 0))
  await click('Mute sound')
  async function solve(level: Level) {
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Shift+h')
      await button(/^Place \w+ here$/).waitFor()
      await page.keyboard.press('h')
      if (await page.locator('.board-shell.solved').count()) break
    }
    await dialog.waitFor()
    assert.equal(await dialog.locator('.poem').getAttribute('aria-label'), level.line)
    const text = await dialog.locator('.poem > span').allTextContents()
    assert.equal(text.join(' '), level.line)
    // Punctuation and possessive endings appear after the animated letters.
    const words = await dialog.locator('[data-reveal]').evaluateAll(pieces =>
      pieces.map(el =>
        Array.from(el.querySelectorAll('em'), letter => letter.textContent)
          .join('')
          .toUpperCase(),
      ),
    )
    assert.deepEqual(words.sort(), [...level.words].sort())
  }
  for (const [id, level] of levels.entries()) {
    assert.equal(await page.locator('h1').textContent(), level.title)
    assert.equal(await page.locator('.chapter-string i').count(), 8)
    assert.equal(await page.locator('.chapter-string [data-complete]').count(), id % 8)
    assert.equal(
      await page.locator('.chapter-string [data-current]').evaluate(el => el.matches(':last-child')),
      id % 8 === 7,
    )
    assert.equal(await page.locator('.level-title').textContent(), 'Level ' + String(id + 1).padStart(2, '0'))
    if (id >= 2 && id !== 8) {
      assert.equal(await page.locator('.guidance').textContent(), '', level.title + ' has an unexpected prompt')
      assert.equal(await page.locator('.tile.focus-pair').count(), 0)
    }
    const box = await page.locator('.toolbar').boundingBox()
    assert(box && box.y + box.height <= 844, 'Controls below viewport in ' + level.title)
    await solve(level)
    if (otherReadings[id]) {
      assert.equal(await dialog.locator('.reading-count').textContent(), 'One of two lines')
      await click('Find the other line')
      await solve(otherReadings[id])
      assert.equal(await dialog.locator('.reading-count').textContent(), 'Both lines found')
      await button('Replay').waitFor()
    }
    if ((id + 1) % 8 === 0) console.log('Finished', level.title, 'at level', id + 1)
    if (id + 1 < levels.length) await click((id + 1) % 8 ? 'Next level' : 'Next chapter')
  }
  await button('Read the story').waitFor()
  assert.equal(await page.locator('.win .voyage-link').getAttribute('href'), '?voyage')
  await click('Keep playing')
  await page.locator('.level-title').getByText('Free play').waitFor()
  const first = await page.locator('h1').textContent()
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Shift+h')
    await button('Place').waitFor()
    await page.keyboard.press('h')
    if (await page.locator('.board-shell.solved').count()) break
  }
  await click('Another puzzle')
  const second = await page.locator('h1').textContent()
  assert.notEqual(first, second)
  await click('Hint')
  await click('Highlight')
  await click('Preview')
  await click('Place')
  const positions = () => page.locator('.word').evaluateAll(els => els.map(el => el.getAttribute('aria-label')))
  const moved = await positions()
  await page.reload()
  await button('Undo').waitFor()
  assert.equal(await page.locator('h1').textContent(), second)
  assert.deepEqual(await positions(), moved)
  await page.setViewportSize({ width: 320, height: 568 })
  await click('Levels')
  await button('Free play').waitFor()
  assert.equal(await dialog.locator('[data-solved]').count(), 8)
  await click('Journal')
  const solved = levels.map((_, i) => i)
  const readings = otherReadings.map(other => (other ? [0, 1] : []))
  for (const [i, chapter] of chapters.entries()) {
    await click(chapter)
    const note = postscript({ solved, readings }, i)?.line
    assert(note, chapter)
    assert.equal(await dialog.locator('.postscript').textContent(), 'P.S. ' + note)
    const reversed = readings.map(lines => lines.toReversed())
    assert.notEqual(postscript({ solved, readings: reversed }, i)?.line, note)
    const pending = readings.map(lines => lines.slice(0, 1))
    const missing = postscript({ solved, readings: pending }, i)?.missing
    assert(missing !== undefined && otherReadings[missing] && Math.floor(missing / 8) === i)
    assert.equal(postscript({ solved: solved.filter(id => id !== i * 8), readings }, i), undefined)
    assert.deepEqual(
      (await dialog.locator('.journal p').allTextContents()).map(t => t.trim()),
      levels.slice(i * 8, i * 8 + 8).map(l => l.line),
    )
    for (const [k, other] of otherReadings.slice(i * 8, i * 8 + 8).entries()) {
      if (!other) continue
      const verse = dialog.locator('.journal p').nth(k)
      await verse.locator('.two-lines').click()
      assert.equal((await verse.textContent())?.trim(), other.line)
      await verse.locator('.two-lines').click()
    }
    assert(await dialog.evaluate(d => d.scrollWidth === d.clientWidth), 'Horizontal overflow in ' + chapter)
  }
  await click('Free play')
  assert.deepEqual(await positions(), moved)
  assert.deepEqual(errors, [])
  console.log('Offline campaign, all word reveals, journal, free play and save reload passed.')
} finally {
  await browser.close()
}
