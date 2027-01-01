import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons, center, touchEvents } from './browser.ts'
import { light, luz } from '../src/shores/light.ts'
import { layout } from '../src/game/layout.ts'
import { cells } from '../src/game/rules.ts'
import type { Placement } from '../src/game/types.ts'

const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  for (const story of [light, luz]) {
    const pt = story === luz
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
    page.setDefaultTimeout(14000)
    await page.goto(root + '?shores' + (pt ? '&lang=pt' : ''))
    await button(pt ? 'Livro' : 'Storybook').tap()
    await button(pt ? 'Mais histórias' : 'More stories').tap()
    await page.getByRole('link', { name: story.title }).tap()
    await button(pt ? 'Silenciar' : 'Mute sound').tap()
    const toggle = async (symbols: boolean) => {
      await button(pt ? 'Tema' : 'Theme').tap()
      await button(symbols ? (pt ? 'Usar símbolos' : 'Use symbols') : pt ? 'Usar letras' : 'Use letters').tap()
    }
    for (const [i, entry] of story.pages.entries()) {
      const l = entry.layout!
      const piece = (j: number) => page.locator('[data-word-index="' + j + '"]')
      const grid = page.locator('.sh-board .board')
      await page.getByRole('heading', { name: entry.title, exact: true }).waitFor()
      assert.equal(await page.locator('.tile .sh-mark').count(), 0)
      assert.deepEqual(await page.locator('.word .strip').allTextContents(), l.words)
      assert.equal(await page.locator('.tile.ring').count(), l.rings?.length)
      if (!i) {
        await toggle(true)
        assert.equal(await page.locator('.tile .sh-mark').count(), l.words.join('').length)
        await toggle(false)
      }
      assert.equal(await page.locator('.sh-result').count(), 0)
      const solve = async (goal: Placement[], intro: boolean) => {
        const order = l.words.map((_, j) => j).filter(j => !l.fixed.includes(j))
        if (intro) order.sort((a, b) => Number(l.rings![0].index === b) - Number(l.rings![0].index === a))
        for (const j of order) {
          const dest = goal[j]
          const word = l.words[j]
          const tile = piece(j).locator('.tile')
          const point = async (k: number) => {
            const rect = (await grid.boundingBox())!
            const cell = cells(word, dest)[k]
            return { x: rect.x + ((cell.x + 0.5) * rect.width) / 9, y: rect.y + ((cell.y + 0.5) * rect.width) / 9 }
          }
          if (l.stars && (await piece(j).evaluate(el => el.classList.contains('vertical'))) !== dest.vertical) {
            await tile.nth(Math.floor(word.length / 2)).tap()
          }
          const k = intro ? (l.rings!.find(r => r.index === j)?.at ?? -1) : Math.floor(word.length / 2)
          const grip = k < 0 ? 0 : k
          const from = await center(tile.nth(grip)),
            to = await point(grip)
          if (Math.hypot(to.x - from.x, to.y - from.y) > 3) {
            await touch('touchStart', from)
            await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
            await touch('touchMove', to)
            if (intro && k >= 0) await page.locator('.ring.joining').waitFor()
            await touch('touchEnd')
          }
          if (await page.locator('.sh-result').count()) break
          for (const m of [0, word.length - 1]) {
            const pos = await center(tile.nth(m)),
              expected = await point(m)
            assert(
              Math.hypot(pos.x - expected.x, pos.y - expected.y) < 2,
              entry.title + ' ' + word + ' ' + m + ' ' + JSON.stringify({ pos, expected }),
            )
          }
          if (intro && k >= 0) {
            await page.locator('.ring.joined').waitFor()
            assert.equal(await page.locator('.ring.joined .face').textContent(), word[k])
            await toggle(true)
            await page.locator('.ring.joined .sh-mark').waitFor()
            await page.reload()
            await page.locator('.ring.joined').waitFor()
            assert.deepEqual(await page.locator('.word .strip').allTextContents(), l.words)
          }
        }
        await page.locator('.sh-result').waitFor()
        assert.equal(await page.locator('.sh-result p').textContent(), entry.line)
        assert.equal(await page.locator('.tile .sh-mark').count(), 0)
        assert.equal(await page.locator('.ring:not(.joined)').count(), 0)
        const result = (await page.locator('.sh-result').boundingBox())!
        for (const t of await page.locator('.word').all()) {
          const box = (await t.boundingBox())!
          assert(box.y + box.height <= result.y + 1, entry.title + ' reading covers board')
        }
        assert(result.x >= -1 && result.x + result.width <= viewport.width + 1, entry.title + ' controls fit')
      }
      await solve(l.solution, i === 0)
      if (i === 7) {
        await button(pt ? 'Outra forma' : 'Another shape').tap()
        const second = pt ? 'E1V C3V B5H F4V C3H' : 'E4V D5H F3V C7H C3H'
        await solve(layout(second, second).solution, false)
        await page.reload()
        await button(pt ? 'Suas constelações' : 'Your constellations').tap()
        assert.equal(await page.locator('.sh-sky').count(), 2)
        await page.locator('.sh-collection button').first().tap()
        await page.locator('.sh-result').waitFor()
      }
      await page.locator('.sh-result .sh-next').tap()
    }
    await page.locator('article').waitFor()
    assert.equal(await page.locator('article p').count(), 8)
    assert.deepEqual(errors, [])
    console.log(story.title + ' · all eight pages solved by touch with whole words, two constellations saved.')
    await page.close()
  }
} finally {
  await browser.close()
}
