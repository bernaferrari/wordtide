import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { center } from './browser.ts'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: root.startsWith('file:'),
    reducedMotion: 'no-preference',
  })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.goto(root + '?curiosities=29')
  const stream = page.locator('[data-strip="0"]')
  await stream.waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'))
  const cell = (n: number) => page.locator('[data-cell-id="' + n + '"]')
  const dock = await center(stream)
  const upper = await center(cell(2))
  const lower = await center(cell(20))
  const ribbon = page.locator('.cg-ribbon')
  const glyph = ribbon.locator('span').nth(2)
  const move = ({ x, y }: { x: number; y: number }) => page.mouse.move(x, y)
  const step = async (ms: number) => {
    await page.clock.runFor(ms)
    return center(glyph)
  }
  await move(dock)
  await page.mouse.down()
  await move(lower)
  const start = await step(16)
  assert(start.y > lower.y + 30, 'First frame should lift from the drawer')
  const opening = await step(48)
  assert(opening.y < start.y && opening.y > lower.y)
  const node = await glyph.elementHandle()
  await move(upper)
  const up = await step(64)
  assert(up.y < lower.y && up.y > upper.y)
  await move(lower)
  const reversal = await step(16)
  assert(Math.abs(reversal.y - up.y) < 45, 'Changing targets should preserve velocity')
  assert(await glyph.evaluate((el, old) => el === old, node), 'Keep the same glyph while reversing')
  await page.mouse.up()
  await page.clock.runFor(460)
  assert.equal(await ribbon.count(), 0)
  assert.equal(await cell(20).textContent(), 'R')

  // Catch a returning word before it reaches the drawer and pull it to the upper bridge.
  await move(lower)
  await page.mouse.down()
  await move(dock)
  await page.mouse.up()
  const caught = await step(48)
  await move(caught)
  assert(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('.cg-ribbon'), caught))
  await page.mouse.down()
  await move(upper)
  const resumed = await step(16)
  assert(Math.abs(resumed.y - caught.y) < 65, 'A second grab starts at the visible strip')
  await page.mouse.up()
  await page.clock.runFor(500)
  assert.equal(await cell(2).textContent(), 'R')
  assert.equal(await ribbon.count(), 0)
  assert.equal(await page.locator('[data-arrival],[data-away]').count(), 0)
  // High tide starts with a row of three above another three. Removing
  // two bottom words used to sweep SAIL diagonally across ROPE's hit area.
  await page.goto(root + '?curiosities=9')
  await page.locator('[data-strip="0"]').waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  for (const i of [0, 1]) {
    const strip = page.locator('[data-strip="' + i + '"]')
    await strip.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.evaluate(() =>
      document
        .getAnimations()
        .filter(a => a.id === 'drawer')
        .forEach(a => a.finish()),
    )
  }
  const order = await page.locator('.cg-strip button').allTextContents()
  assert.deepEqual(order, ['ROPE', 'SAIL', 'EVIL', 'TOP'])
  assert.deepEqual(errors, [])
  console.log('Verified lift, elastic reversal, drop and mid-return catch on Two crossings.')
} finally {
  await browser.close()
}
