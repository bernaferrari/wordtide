import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons, center, touchEvents } from './browser.ts'
import { echo, eco } from '../src/shores/echoStory.ts'
import { echoMove, echoHint, inspectEcho } from '../src/shores/echo.ts'
import { cells } from '../src/game/rules.ts'

const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  for (const story of [echo, eco]) {
    const pt = story === eco
    const viewport = pt ? { width: 320, height: 568 } : { width: 390, height: 844 }
    const page = await browser.newPage({
      viewport,
      isMobile: true,
      hasTouch: true,
      offline: root.startsWith('file:'),
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(16000)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    const button = buttons(page)
    const touch = touchEvents(await page.context().newCDPSession(page))
    await page.goto(root + '?shores' + (pt ? '&lang=pt' : ''))
    await button(pt ? 'Livro' : 'Storybook').tap()
    await button(pt ? 'Mais histórias' : 'More stories').tap()
    await page.getByRole('link', { name: story.title, exact: true }).tap()
    await button(pt ? 'Silenciar' : 'Mute sound').tap()
    const piece = (index: number) => page.locator('[data-word-index="' + index + '"]')
    const grid = page.locator('.echo-board')
    for (const [i, p] of story.pages.entries()) {
      await page.getByRole('heading', { name: p.title, exact: true }).waitFor()
      const e = p.echo!
      let b = e.start
      const verify = async () => {
        const values = await page
          .locator('.echo-output')
          .evaluateAll(els => els.map(el => el.getAttribute('data-word')))
        assert.deepEqual(values, inspectEcho(e, b).echoes, p.title)
      }
      await verify()
      if (!i) {
        await piece(e.sources.length).locator('.tile').nth(1).tap()
        assert(await piece(e.sources.length).evaluate(el => el.classList.contains('vertical')))
        await button(pt ? 'Desfazer' : 'Undo').tap()
        assert(!(await piece(e.sources.length).evaluate(el => el.classList.contains('vertical'))))
      }
      if (i === 1) {
        await button(pt ? 'Dica' : 'Hint').tap()
        await button(pt ? 'Colocar' : 'Place').tap()
        await button(pt ? 'Desfazer' : 'Undo').tap()
        await verify()
      }
      let step = 0
      while (!inspectEcho(e, b).won) {
        assert(step++ < 16)
        const m = echoHint(e, b)!
        const { index, to, swap } = m
        const before = b[index]
        const rect = (await grid.boundingBox())!
        const size = rect.width / 9
        const source = index < e.sources.length
        const pivot = source
          ? 1
          : cells(e.goals[0], to).findIndex(
              (cell, k) =>
                !e.slots.some(s => s !== to && cells(e.goals[0], s).some(t => cell.x === t.x && cell.y === t.y)) &&
                !e.slots.some(
                  s =>
                    s !== before &&
                    cells(e.goals[0], s).some(t => {
                      const start = cells(e.goals[0], before)[k]
                      return start.x === t.x && start.y === t.y
                    }),
                ),
            )
        const from = await center(piece(index).locator('.tile').nth(pivot))
        const target = source
          ? { x: swap === undefined ? from.x : (await center(piece(swap))).x, y: from.y + (to.y - before.y) * size }
          : {
              x: rect.x + size * (to.x + 0.5 + (to.vertical ? 0 : pivot)),
              y: rect.y + size * (to.y + 0.5 + (to.vertical ? pivot : 0)),
            }
        await touch('touchStart', from)
        await touch('touchMove', { x: (from.x + target.x) / 2, y: (from.y + target.y) / 2 })
        await touch('touchMove', target)
        await touch('touchEnd')
        b = echoMove(e, b, m)!
        await verify()
        if (i === 8 && step === 1) {
          await page.reload()
          await grid.waitFor()
          await verify()
          assert.equal(await page.locator('.echo-seated').count(), 2)
        }
      }
      await page.locator('.sh-result').waitFor()
      assert.equal(await page.locator('.sh-result p').textContent(), p.line)
      const result = (await page.locator('.sh-result').boundingBox())!
      for (const t of await page.locator('.echo-output').all()) {
        const box = (await t.boundingBox())!
        assert(box.y + box.height <= result.y + 1, p.title + ' text covers echo')
      }
      await page.locator('.sh-result .sh-next').tap()
    }
    await page.locator('article').waitFor()
    assert.deepEqual(
      await page.locator('article p').allTextContents(),
      story.pages.map(p => p.line),
    )
    assert.deepEqual(errors, [])
    console.log(story.title + ' · ten boards solved by touch, rotation, undo and resume passed.')
    await page.close()
  }
} finally {
  await browser.close()
}
