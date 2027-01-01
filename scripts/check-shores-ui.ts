import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons, center, touchEvents } from './browser.ts'
import { brothers, irmaos, fromBook } from '../src/shores/stories.ts'
import { compile } from '../src/shores/compile.ts'

const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  for (const [s, story] of [brothers, irmaos, fromBook('genesis'), fromBook('genesis-pt')].entries()) {
    const pt = story.language === 'pt-BR'
    const puzzles = compile(story)
    const viewport = [
      { width: 390, height: 844 },
      { width: 320, height: 568 },
      { width: 1280, height: 800 },
      { width: 844, height: 390 },
    ][s]
    const page = await browser.newPage({
      viewport,
      isMobile: s !== 2,
      hasTouch: true,
      reducedMotion: 'reduce',
      offline: root.startsWith('file:'),
    })
    page.setDefaultTimeout(30000)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    const button = buttons(page)
    const touch = touchEvents(await page.context().newCDPSession(page))
    const drag = async (a: string, k: number, b: string, n: number) => {
      const tile = (word: string, i: number) => page.locator('[data-word="' + word + '"] .tile').nth(i)
      const start = await center(tile(a, k)),
        end = await center(tile(b, n))
      await touch('touchStart', start)
      await touch('touchMove', { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })
      await touch('touchMove', end)
      await touch('touchEnd')
    }
    await page.goto(root + ['?shores', '?shores&lang=pt', '?shores=genesis', '?shores=genesis&lang=pt'][s])
    await page.locator('.sh-board').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), story.language)
    await button(pt ? 'Silenciar' : 'Mute sound').tap()
    if (s === 0) {
      await drag('HAND', 2, 'SAND', 2)
      await page.locator('[data-word=HAND] .joined').waitFor()
      const paint = () =>
        page.locator('[data-word=HAND] .strip').evaluate(el => {
          const style = getComputedStyle(el, '::before')
          return { fill: style.backgroundImage, radius: style.borderRadius, gap: style.top }
        })
      const prism = await paint()
      assert.match(prism.fill, /gradient/)
      await button('Theme').tap()
      await button('Ink').tap()
      assert.deepEqual(await paint(), { ...prism, fill: 'none' })
      await page.reload()
      await page.locator('[data-theme=ink] [data-word=HAND] .joined').waitFor()
      await button('Undo').tap()
      assert.equal(await page.locator('.joined').count(), 0)
      await drag('HAND', 2, 'SAND', 2)
      await page.reload()
      await page.locator('[data-word=HAND] .joined').waitFor()
      await drag('SUN', 0, 'SAND', 0)
      await page.locator('.sh-result').waitFor()
    }
    for (const [i, entry] of story.pages.entries()) {
      await page.getByRole('heading', { name: entry.title, exact: true }).waitFor()
      if (s === 0 && i === 1) {
        const outline = page.locator('.contour')
        assert.equal(await outline.getAttribute('data-visible'), '2')
        await page.locator('[data-word=TIDE] .tile').first().tap()
        assert.equal(await outline.getAttribute('data-visible'), '3')
      }
      if (story.id === 'brothers' && [2, 3, 7].includes(i)) {
        const level = puzzles[i].level
        assert(level.linked)
        assert.equal(await page.locator('.anchor-marker').count(), 0)
        const grid = await page.locator('.sh-board .board').boundingBox()
        assert(grid)
        const pieces = level.linked.map(k => page.locator('[data-word-index="' + k + '"]'))
        const centers = () => Promise.all(pieces.map(center))
        const before = await centers()
        for (const [j, piece] of pieces.entries()) {
          const grip = piece.locator('.tile:not(.joined)').first()
          if (i === 3) {
            await grip.tap()
            for (const [side, k] of level.linked.entries()) {
              assert.equal(
                await pieces[side].evaluate(el => el.classList.contains('vertical')),
                level.solution[k].vertical,
              )
            }
          } else {
            const k: number = level.linked[j]
            const start = await center(grip)
            const dx: number = ((level.solution[k].x - level.start[k].x) * grid.width) / 9
            const dy: number = ((level.solution[k].y - level.start[k].y) * grid.width) / 9
            await touch('touchStart', start)
            await touch('touchMove', { x: start.x + dx / 2, y: start.y + dy / 2 })
            await page.locator('.word.held.moving').nth(1).waitFor()
            const midway = await centers()
            for (const [side, pos] of midway.entries()) {
              assert(Math.hypot(pos.x - before[side].x, pos.y - before[side].y) > 4)
            }
            await touch('touchMove', { x: start.x + dx, y: start.y + dy })
            await touch('touchEnd')
            const after = await centers()
            for (const [side, pos] of after.entries()) {
              assert(Math.hypot(pos.x - before[side].x - dx, pos.y - before[side].y - dy) < 1)
            }
            if (i === 7) assert(Number(await page.locator('.contour').getAttribute('data-visible')) > 2)
          }
          await button(pt ? 'Desfazer' : 'Undo').tap()
          assert.deepEqual(await centers(), before)
        }
      }
      if (s === 0 && i === 4) {
        const before = await center(page.locator('[data-word=FRONT]'))
        await drag('FRONT', 2, 'TEETH', 2)
        const after = await center(page.locator('[data-word=FRONT]'))
        assert(Math.abs(before.x - after.x) > 30)
      }
      for (let n = 0; n < 17 && !(await page.locator('.sh-result').count()); n++) {
        await page.keyboard.press('h')
        await page.locator('.suggestion').waitFor()
        await page.keyboard.press('h')
      }
      const result = page.locator('.sh-result p')
      const line = await result.textContent()
      assert(
        line?.startsWith(entry.line) || (entry.alternate && line?.startsWith(entry.alternate)),
        entry.title + ' result ' + line,
      )
      const box = await result.boundingBox()
      const heading = await page.locator('h1').boundingBox()
      assert(
        box && heading && box.y >= heading.y + heading.height - 1 && box.y + box.height <= viewport.height,
        entry.title + ' text fits',
      )
      if (entry.alternate) {
        if (s === 0) await drag('LOST', 1, 'LAST', 1)
        else await page.locator('.sh-swap').tap()
        await page.waitForFunction(previous => document.querySelector('.sh-result p')?.textContent !== previous, line)
        await page.reload()
        assert.notEqual(await result.textContent(), line)
      }
      if (i !== 7) await page.locator('.sh-result .sh-next').tap()
    }
    await page.locator('.sh-result .sh-next').tap()
    await page.locator('article').waitFor()
    assert.equal(await page.locator('article p').count(), 8)
    await page.keyboard.press('Escape')
    await page.reload()
    await page.locator('.sh-result').waitFor()
    if (!s) {
      await button('How to play').click()
      await button('Theme Ink').click()
      await button('Coast').click()
      await page.locator('.sh-view').waitFor()
      await button('Theme').tap()
      await button('Hills').tap()
      await page.locator('[data-theme=hills] .sh-view').waitFor()
      await button('Theme').tap()
      await button('Prism').tap()
      await page.locator('[data-theme=prism] .art').waitFor()
      await button('Storybook').click()
      await button('More stories').click()
      await page.getByRole('link', { name: 'Original story' }).click()
      await page.locator('.brand').waitFor()
      await page.getByRole('link', { name: 'Two Shores' }).click()
      await page.locator('.sh-result').waitFor()
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log(story.title + ' at ' + viewport.width + '×' + viewport.height + ' passed')
  }
} finally {
  await browser.close()
}
