import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons, center, touchEvents } from './browser.ts'
import { six, seis } from '../src/shores/six.ts'
import { cells } from '../src/game/rules.ts'

const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  for (const story of [six, seis]) {
    const pt = story === seis
    const viewport = pt ? { width: 320, height: 568 } : { width: 390, height: 844 }
    const page = await browser.newPage({
      viewport,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      offline: root.startsWith('file:'),
    })
    const button = buttons(page)
    const touch = touchEvents(await page.context().newCDPSession(page))
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(8000)
    await page.goto(root + '?shores' + (pt ? '&lang=pt' : ''))
    await button(pt ? 'Livro' : 'Storybook').tap()
    await button(pt ? 'Mais histórias' : 'More stories').tap()
    await page.getByRole('link', { name: story.title }).tap()
    await button(pt ? 'Silenciar' : 'Mute sound').tap()
    for (const [i, entry] of story.pages.entries()) {
      const l = entry.layout!
      await page.getByRole('heading', { name: entry.title, exact: true }).waitFor()
      assert.deepEqual(await page.locator('.word .strip').allTextContents(), l.words)
      const tile = (j: number) => page.locator('[data-word-index="' + j + '"] .tile')
      const drag = async (j: number, swap?: number) => {
        const mid = Math.floor(l.words[j].length / 2)
        const grid = (await page.locator('.sh-board .board').boundingBox())!
        const cell = cells(l.words[j], l.solution[j])[mid]
        const from = await center(tile(j).nth(mid))
        const to =
          swap !== undefined
            ? await center(tile(swap).nth(mid))
            : { x: grid.x + ((cell.x + 0.5) * grid.width) / 9, y: grid.y + ((cell.y + 0.5) * grid.width) / 9 }
        await touch('touchStart', from)
        await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
        await touch('touchMove', to)
        await touch('touchEnd')
        const pos = await center(tile(j).nth(mid))
        if (!(await page.locator('.sh-result').count()))
          assert(
            Math.hypot(pos.x - to.x, pos.y - to.y) < 2,
            entry.title + ' ' + l.words[j] + JSON.stringify({ pos, to }),
          )
      }
      if (i === 2) {
        assert.equal(await page.locator('.joined').count(), 6)
        await button(pt ? 'Dica' : 'Hint').tap()
        assert.equal(await page.locator('.word.suggested').count(), 2)
        await button(pt ? 'Colocar' : 'Place').tap()
        await button(pt ? 'Desfazer' : 'Undo').tap()
        if (pt) {
          await drag(2, 1)
          await drag(3, 5)
          await drag(5, 1)
          await drag(1)
        } else {
          await drag(0, 4)
          await page.reload()
          await page.locator('[data-word=HOME].vertical').waitFor()
          await drag(3, 5)
          await drag(4)
        }
      } else {
        for (const j of l.words.keys()) if (!l.fixed.includes(j)) await drag(j)
      }
      await page.locator('.sh-result').waitFor()
      assert.equal(await page.locator('.sh-result p').textContent(), entry.line)
      const result = (await page.locator('.sh-result').boundingBox())!
      for (const t of await page.locator('.word').all()) {
        const box = (await t.boundingBox())!
        assert(box.y + box.height <= result.y + 1, entry.title + ' reading covers board')
      }
      await page.locator('.sh-result .sh-next').tap()
    }
    await page.locator('article').waitFor()
    assert.deepEqual(
      await page.locator('article p').allTextContents(),
      story.pages.map(p => p.line),
    )
    assert.deepEqual(errors, [])
    console.log(story.title + ' · three touch solves, swaps, undo, resume and reading passed.')
    await page.close()
  }
} finally {
  await browser.close()
}
