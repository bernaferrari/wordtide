import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons, center, touchEvents } from './browser.ts'
import { mirror, espelho } from '../src/shores/echoStory.ts'

const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  for (const story of [mirror, espelho]) {
    const pt = story === espelho
    const entry = story.pages[0],
      e = entry.echo!
    const viewport = pt ? { width: 320, height: 568 } : { width: 390, height: 844 }
    const page = await browser.newPage({
      viewport,
      isMobile: true,
      hasTouch: true,
      offline: root.startsWith('file:'),
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(30000)
    const button = buttons(page)
    const touch = touchEvents(await page.context().newCDPSession(page))
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(root + '?shores=echo' + (pt ? '&lang=pt' : ''))
    await button(pt ? 'Livro' : 'Storybook').tap()
    await button(pt ? 'Mais histórias' : 'More stories').tap()
    await page.getByRole('link', { name: story.title, exact: true }).tap()
    await page.getByRole('heading', { name: entry.title }).waitFor()
    const tile = (i: number, k: number) => page.locator('[data-word-index="' + i + '"] .tile').nth(k)
    const words = () => page.locator('.echo-output').evaluateAll(els => els.map(el => el.getAttribute('data-word')))
    const original = await words()
    const drag = async (i: number, k: number, target: { x: number; y: number }) => {
      const from = await center(tile(i, k))
      await touch('touchStart', from)
      await touch('touchMove', { x: (from.x + target.x) / 2, y: (from.y + target.y) / 2 })
      await touch('touchMove', target)
      await touch('touchEnd')
    }
    for (const i of [0, 1]) {
      await drag(i, 1, await center(tile(3 - i, 1)))
      assert.equal((await words())[0], original[0])
    }
    assert.deepEqual(await words(), e.goals.toReversed())
    const grid = (await page.locator('.echo-board').boundingBox())!
    const slot = e.slots[0]
    await drag(5, 0, { x: grid.x + (grid.width * (slot.x + 0.5)) / 9, y: grid.y + (grid.width * (slot.y + 0.5)) / 9 })
    const line = page.locator('.sh-result p')
    await line.waitFor()
    assert.equal(await line.textContent(), entry.line)
    const reverse = button(pt ? 'Inverter' : 'Read back')
    await reverse.tap()
    assert.equal(await line.textContent(), entry.back)
    assert.deepEqual(await words(), original)
    const a = await center(tile(4, pt ? 0 : 1)),
      b = await center(tile(5, 1))
    assert(Math.hypot(a.x - b.x, a.y - b.y) < 1)
    assert.equal(await page.locator('.echo-beam.reverse').count(), 2)
    await page.reload()
    await line.waitFor()
    assert.equal(await line.textContent(), entry.back)
    assert.deepEqual(await words(), original)
    const next = page.locator('.sh-result .sh-next')
    const rect = (await next.boundingBox())!
    assert(rect.x + rect.width <= viewport.width)
    await reverse.tap()
    assert.deepEqual(await words(), e.goals.toReversed())
    await next.tap()
    await page.locator('.echo-board').waitFor()
    await page.waitForURL(url => url.searchParams.get('shores') === 'echo')
    assert.deepEqual(errors, [])
    console.log(story.title + ' · two swaps, both readings, reload and return to Echo passed.')
    await page.close()
  }
} finally {
  await browser.close()
}
