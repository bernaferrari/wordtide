import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { journey, message } from '../src/gallery/journey.ts'
import { replay, choices, guide, turnGroup, turnHint, type Chunk, type Match } from '../src/gallery/islands.ts'
import { startPage } from '../src/gallery/words.ts'
import { center, touchEvents } from './browser.ts'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: root.startsWith('file:'),
    reducedMotion: 'reduce',
  })
  const errors: string[] = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(5000)
  const touch = touchEvents(await p.context().newCDPSession(p))
  async function drag(from: string, to: string) {
    const a = await center(p.locator(from)),
      b = await center(p.locator(to))
    await touch('touchStart', a)
    await touch('touchMove', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    await touch('touchMove', b)
    await touch('touchEnd')
  }
  await p.goto(root)
  await p.locator('.cg-library').waitFor()
  assert.equal(await p.locator('.cg-index section > div a').count(), 40)
  // Start out of order. Opening the letter should preserve the active puzzle.
  await p.locator('.cg-index a').nth(9).tap()
  await p.getByRole('link', { name: 'Journey' }).tap()
  // The bonus is independent of both the chapter bookmark and the letter.
  const bonus = p.getByRole('link', { name: /TENET/ })
  await bonus.tap()
  await p.getByRole('heading', { name: 'The Sator square' }).waitFor()
  for (const i of [2, 4, 3, 1, 0]) {
    await drag('[data-strip="' + i + '"]', '[data-cell-id="' + (4 - i) * 6 + '"]')
  }
  assert.equal((await p.locator('.cg-matrix button').allTextContents()).join(''), 'ROTASOPERATENETAREPOSATOR')
  await p.reload()
  await p.getByRole('link', { name: 'Finish' }).tap()
  assert.equal(await p.locator('.cg-cover .cg-main').getAttribute('href'), '?curiosities=10')
  await p.getByRole('link', { name: 'Letter', exact: true }).tap()
  const previews = p.locator('.cg-passage a > svg:first-child')
  assert.equal(await previews.count(), 40)
  assert.equal(await p.locator('.cg-letterbook q').textContent(), 'Somewhere inside a shell…')
  assert.equal(await p.locator('.cg-passage a').nth(30).getAttribute('href'), '?curiosities=31')
  await p.locator('.cg-cover .cg-main').tap()
  await p.getByRole('heading', { name: journey[9].title, exact: true }).waitFor()
  await p.getByRole('link', { name: 'Journey' }).tap()
  await p.locator('.cg-index a').first().tap()
  for (const [n, s] of journey.entries()) {
    await p.getByRole('heading', { name: s.title, exact: true }).waitFor()
    if (n % 5 === 0) console.log('Chapter ' + (1 + n / 5) + ' · ' + s.title)
    if (n === 5) {
      await p.getByRole('link', { name: 'Journey' }).tap()
      await p.reload()
      await p.getByRole('link', { name: 'Continue' }).tap()
      await p.getByRole('heading', { name: s.title, exact: true }).waitFor()
    }
    if ('kind' in s) {
      // Place by the actual rack and board, including every face change.
      const page = startPage(s)
      for (const [i, word] of s.words.entries()) {
        const strip = '[data-strip="' + i + '"]'
        if (page[i].face === 1) await p.locator(strip).tap()
        const path = s.slots[i].path
        const cell =
          path.find(
            k =>
              !s.slots.some((slot, index) => index > i && slot.path.length === word[0].length && slot.path.includes(k)),
          ) ?? path[0]
        await drag(strip, '[data-cell-id="' + cell + '"]')
        if (i < page.length - 1)
          assert.equal(await p.locator('[data-strip]').count(), page.length - i - 1, s.title + ' / ' + word[0])
      }
    } else {
      let parts: Chunk[] = replay(s, s.start)!
      while (parts.length > 1) {
        // On the turned deals, make the available joins first, then
        // turn the whole four- or six-word group in one tap.
        const options: Match[] = choices(s, parts)
        if (!options.length) {
          const index: number = turnHint(s, parts)!
          assert.equal(parts[index].words.length, s.groups.length === 3 ? 4 : 6)
          await p.locator('[data-tile="' + parts[index].tiles[0].id + '"]').tap()
          parts = turnGroup(s, parts, index)
          continue
        }
        const { u, v, next }: Match =
          options.findLast((m: Match): boolean => m.next.length === 1 || !!guide(s, m.next)) ?? options[0]
        await drag('[data-tile="' + u.id + '"]', '[data-tile="' + v.id + '"]')
        assert.equal(await p.locator('.gather-group').count(), next.length, s.title + ' / ' + u.id + ' and ' + v.id)
        parts = next
      }
    }
    assert.equal(await p.locator('blockquote').textContent(), s.line)
    assert.equal(await p.locator('nav .cg-progress').textContent(), 'Puzzle ' + (n + 1) + ' of 40')
    const proceed = p.locator('footer > .cg-main:first-child')
    assert(Math.abs((await center(proceed)).x - 195) < 1)
    await proceed.tap()
  }
  await p.locator('.cg-letterbook').waitFor()
  assert.equal(await p.locator('.cg-passage .read').count(), 40)
  assert.equal(await previews.count(), 0)
  assert.equal((await p.locator('h1').textContent())?.toUpperCase(), message + '.')
  await p.reload()
  await p.locator('.cg-letterbook').waitFor()
  assert.equal(await p.locator('.cg-passage .read').count(), 40)
  assert.deepEqual(errors, [])
  console.log('Played 40 boards in sequence without hints. Letter and chapter progress survived reload.')
} finally {
  await browser.close()
}
