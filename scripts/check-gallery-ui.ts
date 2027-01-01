import { homecoming, guide, opening } from '../src/gallery/islands.ts'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { buttons, center, touchEvents } from './browser.ts'
import { studies, brasil } from '../src/gallery/words.ts'
const browser = await chromium.launch({ channel: 'chrome' })
const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    offline: root.startsWith('file:'),
  })
  const errors: string[] = []
  page.on('pageerror', e => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.setDefaultTimeout(6000)
  const button = buttons(page)
  const touch = touchEvents(await page.context().newCDPSession(page))
  async function drag(a: string, b: string) {
    const x = await center(page.locator(a)),
      y = await center(page.locator(b))
    await touch('touchStart', x)
    await touch('touchMove', { x: (x.x + y.x) / 2, y: (x.y + y.y) / 2 })
    await touch('touchMove', y)
    await touch('touchEnd')
  }
  const open = async (path: string) => {
    await page.goto(root + '?' + path)
    await page.locator('h1').waitFor()
  }
  const cell = (i: number) => '[data-cell-id="' + i + '"]'
  const strip = (i: number) => '[data-strip="' + i + '"]'
  await page.goto(root)
  await page.getByRole('link', { name: 'More stories' }).tap()
  await page.getByRole('link', { name: 'Journey', exact: true }).tap()
  await page.getByRole('link', { name: 'A listening heart' }).tap()
  await drag(strip(0), cell(7))
  assert.equal(await page.locator(strip(0)).count(), 0)
  await page.locator(cell(7) + '.printed').waitFor()
  await drag(strip(3), cell(7))
  assert.equal(await page.locator('.cg-join').count(), 3)
  await button('SHORE').tap()
  await page.locator(cell(0)).tap()
  assert.equal(await page.locator(strip(1)).count(), 0)
  const undo = await center(button('Undo'))
  await touch('touchStart', undo)
  await page.waitForTimeout(410)
  await touch('touchMove', { ...undo, x: undo.x - 30 })
  await page.locator('.rewind-track').waitFor()
  await touch('touchEnd')
  assert.equal(await page.locator('[data-strip]').count(), 3)
  await page.reload()
  assert.equal(await page.locator(strip(0)).count(), 0)
  await page.locator(cell(7) + '.printed').waitFor()
  await button('Restart').tap()
  await open('curiosities=6')
  await button('FLOW').tap()
  await button('WOLF').waitFor()
  await drag(strip(0), cell(studies[5].slots[0].path[1]))
  assert.equal(await page.locator(strip(0)).count(), 0)
  await page.locator(cell(studies[5].slots[0].path[1])).tap()
  await button('WOLF').waitFor()
  await button('Undo').tap()
  await drag(cell(studies[5].slots[0].path[1]), '.cg-rack')
  await button('WOLF').waitFor()
  await button('FLOW').waitFor({ state: 'detached' })
  await open('curiosities=29')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const advice = page.locator('.cg-play > [role=status]')
  assert.equal(await advice.textContent(), '')
  const before = await center(button('MOON'))
  await button('STREAM').tap()
  await button('MASTER').waitFor()
  assert.equal(await advice.textContent(), '')
  await button('Hint').tap()
  assert.equal(await advice.textContent(), 'Tap MASTER to make STREAM.')
  const after = await center(button('MOON'))
  assert(Math.hypot(after.x - before.x, after.y - before.y) < 1, 'Rearranging should keep nearby words in place')
  await button('MASTER').tap()
  await button('STREAM').waitFor()
  // A hold selects the current face. Small movements still count as taps,
  // but an abandoned drag must never be treated as a tap.
  await button('Restart').tap()
  const stream = await center(button('STREAM'))
  await touch('touchStart', stream)
  await page.waitForTimeout(420)
  await touch('touchEnd')
  await page.locator(cell(2) + '.cg-fit').tap()
  assert.equal(await page.locator(cell(0)).textContent(), 'S')
  await page.locator(cell(2)).tap()
  await button('STREAM').waitFor()
  await touch('touchStart', stream)
  await touch('touchMove', { ...stream, x: stream.x + 4 })
  await touch('touchEnd')
  await button('MASTER').waitFor()
  await touch('touchStart', stream)
  await touch('touchMove', { ...stream, y: stream.y - 45 })
  await touch('touchMove', stream)
  await touch('touchEnd')
  await button('MASTER').waitFor()
  await drag(strip(0), cell(2))
  assert.equal(await page.locator(cell(0)).textContent(), 'M')
  await button('Undo').tap()
  await button('MASTER').press('ArrowDown')
  await page.locator(cell(2) + '.cg-ghost').waitFor()
  await button('MASTER').press('Enter')
  assert.equal(await page.locator(cell(0)).textContent(), 'M')
  await page.locator(cell(2)).dragTo(page.locator('.cg-rack'))
  await button('MASTER').click()
  await page.locator(cell(2)).hover()
  assert.equal(await page.locator('.cg-ghost').count(), 6)
  await page.locator(cell(2)).click()
  await button('SALT').click()
  await page.locator(cell(0)).hover()
  await page.locator(cell(0) + '.cg-lock').waitFor()
  await page.locator(cell(0)).click()
  assert.equal(await page.locator('.cg-join').count(), 1, 'A click at a crossing should place the selected word')
  assert.equal(await page.locator('[data-strip]').count(), 4)
  await button('Restart').tap()
  await open('curiosities=31')
  assert.match(await page.locator('.cg-play header').innerText(), /words that bend/i)
  assert.equal(await page.locator('.cg-bend-path circle').count(), 5)
  assert.equal(await page.locator('.panorama').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  await button('Hint').tap()
  assert.equal(await advice.textContent(), 'Tap TOAST to make COAST.')
  await button('TOAST').tap()
  assert.equal(await page.locator('.cg-track[data-bend][data-guide]').count(), 1)
  for (const n of [0, 1, 2, 7, 12]) {
    await page.locator(cell(n)).hover()
    assert.equal((await page.locator('.cg-ghost').allTextContents()).join(''), 'COAST')
  }

  // STAR crosses the end of the bend but cannot fill its five dots.
  await button('STAR').tap()
  const bend = page.locator('.cg-bend-path')
  assert.equal(await bend.locator('circle:visible').count(), 0)
  assert.equal(await page.locator('.cg-track[data-guide]').count(), 1)
  await page.locator(cell(2)).hover()
  assert.equal(await bend.locator('path:visible, circle:visible').count(), 0)
  const dotColor = (n: number) => page.locator(cell(n) + ' .cg-letter').evaluate(el => getComputedStyle(el).color)
  assert.equal(await dotColor(2), await dotColor(5), 'A blocked corner looks like an ordinary empty cell')
  assert.equal(await page.locator('.cg-ghost').count(), 0)
  assert.match(await advice.innerText(), /STAR.*4 letters.*5/)
  await page.locator(cell(2)).tap()
  assert.match(await advice.innerText(), /STAR.*4 letters.*5/)
  await drag(strip(2), cell(2))
  assert.equal(await button('STAR').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.printed').count(), 0)
  assert.equal(await bend.locator('circle:visible').count(), 0)
  await page.locator(cell(13)).hover()
  assert.equal((await page.locator('.cg-ghost').allTextContents()).join(''), 'STAR')
  assert.doesNotMatch(await advice.innerText(), /4 letters/)
  await page.locator(cell(13)).tap()
  assert.equal(await bend.locator('circle:visible').count(), 5)
  await drag(strip(0), cell(2))
  for (const [i, letter] of [...'COAST'].entries())
    assert.equal(await page.locator(cell([0, 1, 2, 7, 12][i])).textContent(), letter)
  assert.equal(await advice.textContent(), '')
  await open('curiosities=35')
  assert.equal(await page.locator('.cg-bend-path > g').count(), 2, 'A nested word shares its bend')
  await button('OWE').tap()
  assert.equal(await bend.locator('circle:visible').count(), 3)
  await open('curiosities=4&lang=pt')
  await button('LEVA').tap()
  await button('VELA').waitFor()
  const tile = (id: string) => '[data-tile="' + id + '"]'
  await open('shores')
  await page.locator('.sh-book').tap()
  await button('More stories').tap()
  await page.getByRole('link', { name: 'Homecoming' }).tap()
  await page.getByText(homecoming[0].title).waitFor()
  await drag(tile('0-2'), tile('3-1'))
  assert.equal(await page.locator('.gather-group').count(), 2, 'nonmatching letters')
  await drag(tile('0-2'), tile('2-2'))
  await page.locator('blockquote').waitFor()
  for (const [i, s] of homecoming.entries()) {
    await open('curiosities=' + (studies.length + i + 1))
    await button('Restart').tap()
    let chunks = opening(s)
    for (let n = 0; chunks.length > 1; n++) {
      const { u, v, next } = guide(s, chunks)!
      if (s.ring && chunks.length === 2) {
        await button('Hint').tap()
        assert.equal(await page.locator('.gather-group .mark').count(), 4)
      }
      if (i === 1) {
        await page.locator(tile(u.id)).tap()
        await page.locator(tile(v.id)).tap()
      } else await drag(tile(v.id), tile(u.id))
      assert.equal(await page.locator('.gather-group').count(), next.length, s.title)
      if (n === 0 && s.ring) {
        await page.reload()
        await page.locator('[data-words="6"]').waitFor()
        await button('Undo').tap()
        assert.equal(await page.locator('.gather-group').count(), 4)
        await button('Hint').tap()
        await button('Place').tap()
      }
      if (s.ring && next.length === 2) assert.equal(await page.locator('[data-words="6"]').count(), 2)
      chunks = next
    }
    assert.equal(await page.locator('blockquote').textContent(), s.line)
    if (s.ring) {
      assert.equal(await page.locator('.cross').count(), 12)
      await page.getByRole('link', { name: 'Finish' }).tap()
      await page.locator('.cg-library').waitFor()
    }
  }
  console.log('Homecoming passed by touch, including two six-word groups and a double crossing.')
  await open('curiosities=40')
  await button('Restart').tap()
  // STARRY lights both Ys. Grab the outer edge of MAYDAY's shared Y
  // and drop at the opposite edge of STARRY's Y.
  const starry = page.locator(tile('9-5'))
  const mayday = page.locator(tile('6-5'))
  await starry.tap()
  assert(await page.locator(tile('6-2') + '.mark').count())
  assert(await page.locator(tile('6-5') + '.mark').count())
  await starry.tap()
  const fromY = await center(mayday)
  const toY = await center(starry)
  const offset = (await mayday.boundingBox())!.width * 0.42
  await touch('touchStart', { x: fromY.x - offset, y: fromY.y })
  await touch('touchMove', { x: toY.x + offset, y: toY.y })
  await page.locator(tile('9-5') + '.mark').waitFor()
  await touch('touchEnd')
  assert.match((await mayday.getAttribute('aria-label'))!, /MAYDAY and YES and STARRY/)
  await button('Undo').tap()
  await drag(tile('9-5'), tile('6-5'))
  assert.equal(await page.locator('.gather-group').count(), 3)
  await button('Undo').tap()
  // A valid crossing can extend past the original nine-column outline.
  await drag(tile('0-1'), tile('8-1'))
  await page.locator('[data-words="6"]').waitFor()
  await page.reload()
  await page.locator('[data-words="6"]').waitFor()
  for (let i = 0; i < 2; i++) {
    await button('Hint').tap()
    await button('Place').tap()
  }
  await page.locator('[data-words="12"]').waitFor()
  await open('curiosities=39')
  await button('Restart').tap()
  await page.locator(tile('2-1')).tap()
  await page.locator(tile('5-1')).tap()
  assert.equal(await page.locator('.gather-group').count(), 3)
  // Previously stranded after joining the Is, WIND can now share
  // its D with END and DUSK on opposite sides.
  await drag(tile('0-3'), tile('3-2'))
  await drag(tile('6-0'), tile('0-3'))
  await page.locator('[data-words="8"]').waitFor()
  await button('Restart').tap()
  await drag(tile('0-2'), tile('3-1'))
  await drag(tile('0-3'), tile('6-0'))
  assert.match(await page.locator('.cg-gather p').innerText(), /Undo/)
  await button('Undo').tap()
  assert.equal(await page.locator('.gather-group').count(), 3)
  await open('garden')
  assert.equal(await page.locator('.cg-daily').count(), 1)
  await page.locator('.cg-daily').tap()
  await page.locator('.cg-play').waitFor()
  for (let i = 0; i < 10 && !(await page.locator('.cg-won').count()); i++) {
    await button('Hint').tap()
    await button('Place').tap()
  }
  await page.getByRole('link', { name: 'Continue' }).tap()
  await page.locator('.cg-days [aria-label*="words complete"]').waitFor()
  await open('classic')
  const letter = (word: string, n: number) => '[data-word="' + word + '"] [data-letter="' + n + '"]'
  await drag(letter('TIDE', 2), letter('DRIFT', 0))
  await page.locator('[data-word="TIDE"] .joined').waitFor()
  const tide = await center(page.locator(letter('TIDE', 0)))
  const drift = await center(page.locator(letter('DRIFT', 1)))
  const size = (await page.locator('.board').boundingBox())!.width / 9
  await touch('touchStart', tide)
  await page.waitForTimeout(430)
  assert.equal(await page.locator('.group-grab').count(), 2)
  await touch('touchMove', { x: tide.x - size, y: tide.y })
  await touch('touchEnd')
  await page.waitForTimeout(270)
  const shifted = await center(page.locator(letter('DRIFT', 1)))
  assert(Math.abs(shifted.x - drift.x + size) < 1, 'Cluster should move by one column')
  await button('Undo').tap()
  assert(Math.abs((await center(page.locator(letter('DRIFT', 1)))).x - drift.x) < 1)
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const saved = JSON.parse(localStorage.getItem(key)!)
    saved.solved = [0, 1, 2, 3, 4, 5, 6, 7]
    localStorage.setItem(key, JSON.stringify(saved))
  })
  await open('curiosities')
  await page.locator('.cg-night-link').tap()
  await page.locator('.cg-night').waitFor()
  const nightCount = await page.locator('[data-strip]').count()
  await button('Hint').tap()
  await button('Place').tap()
  assert.equal(await page.locator('[data-strip]').count(), nightCount - 1)
  const printed = page.locator('.cg-night .printed .cg-letter')
  const visible = await printed.allTextContents()
  assert(visible.length && visible.every(l => l !== '·'))
  await page.reload()
  await printed.first().waitFor()
  assert.deepEqual(await printed.allTextContents(), visible)
  await open('classic&create')
  await page.getByRole('dialog').waitFor()
  console.log('Verified touch stacking, rewind, saved games, flips, garden and composer.')
  for (const [i, s] of [...studies, ...brasil].entries()) {
    const pt = i >= studies.length
    await open('curiosities=' + (pt ? i + 1 - studies.length + '&lang=pt' : i + 1))
    await button(pt ? 'Recomeçar' : 'Restart').tap()
    for (let j = 0; j < s.words.length; j++) {
      await button(pt ? 'Dica' : 'Hint').tap()
      await button(pt ? 'Aplicar' : 'Place').tap()
    }
    assert.equal(await page.locator('blockquote').textContent(), s.line)
    if (i === 0) {
      const download = page.waitForEvent('download')
      await button('Poster').click()
      assert.equal((await download).suggestedFilename(), s.title + '.png')
    }
  }
  assert.deepEqual(errors, [])
  console.log('All 40 word rewards and PNG export work.')
} finally {
  await browser.close()
}
