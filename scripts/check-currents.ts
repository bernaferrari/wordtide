import { buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  const page = await browser.newPage({
    offline: true,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(7500)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const btn = buttons(page)
  const tap = (name: string | RegExp) => btn(name).tap()
  const story = () => page.evaluate(() => localStorage.getItem('wordtide.progress.1'))
  await page.goto(new URL('../Wordtide.html?classic', import.meta.url).href)
  await tap('Hint')
  await tap('Place')
  const save = await story()
  await tap('Levels')
  assert.equal(await btn('Currents').count(), 0)
  await page.goto(new URL('../Wordtide.html#currents', import.meta.url).href)
  await btn('Play mix').waitFor()
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [568, 320],
    [812, 375],
    [768, 1024],
    [1280, 800],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const fits = await page.locator('.current-map').evaluate(el => {
      const r = (s: string) => el.querySelector(s)!.getBoundingClientRect()
      return (
        r('.play-mix').bottom <= innerHeight + 1 &&
        [...el.querySelectorAll('nav button')].every(b => b.getBoundingClientRect().right <= innerWidth + 1)
      )
    })
    assert(fits, 'Map overflows ' + width + 'x' + height)
  }
  await page.setViewportSize({ width: 320, height: 568 })
  await tap('Play mix')
  await page.locator('.trial-board').waitFor()
  await tap('How to play')
  await tap('Keep playing')
  const titles = new Set()
  for (let n = 1; n <= 12; n++) {
    await page.waitForURL('**#mix/' + n)
    await page.locator('.trial-board:not(.finished)').waitFor()
    if (n === 2) {
      await tap('Currents')
      await page.reload()
      await tap('Continue mix')
      await page.waitForURL('**#mix/2')
    }
    const title = await page.locator('h1').innerText()
    titles.add(title)
    const problems = await page.locator('.trial-play').evaluate(el => {
      const box = (selector: string) => el.querySelector(selector)!.getBoundingClientRect()
      const b = box('.trial-board'),
        bar = box('.toolbar')
      return [
        ...(bar.bottom > innerHeight + 1 ? ['toolbar'] : []),
        ...(box('.heading').bottom > b.top + 2 ? ['heading'] : []),
        ...(b.bottom > box('.guidance').top + 2 ? ['guidance'] : []),
      ]
    })
    assert.deepEqual(problems, [], title)
    await page.keyboard.press('h')
    await tap('Cancel')
    for (let i = 0; i < 12; i++) {
      if (await page.locator('.trial-board.finished').count()) break
      await tap('Hint')
      await tap('Place')
    }
    await page.locator('.current-finish').waitFor()
    assert((await page.locator('.current-verse').innerText()).length > 10)
    await page.locator('.current-finish .primary').tap()
  }
  await btn('Replay mix').waitFor()
  assert.equal(titles.size, 12)
  assert.equal(await page.locator('.current-stop [data-done]').count(), 12)
  await tap('Levels')
  await tap('Close')
  await page.locator('.play .board').waitFor()
  assert.equal(await story(), save)
  assert.deepEqual(errors, [])
  console.log(
    'Played the full mix offline, checked the map at eight sizes, resumed after reload and returned to an unchanged story board.',
  )
} finally {
  await browser.close()
}
