import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'

async function center(locator) {
  const box = await locator.boundingBox()
  assert(box, 'Missing board or tile')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function play(browser, url, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 850 },
    hasTouch: mobile, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1,
  })
  page.setDefaultTimeout(45_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const press = locator => mobile ? locator.tap() : locator.click()
  const activate = name => press(button(name))
  const guide = page.getByRole('switch', { name: 'Guided play' })
  const motion = page.getByRole('switch', { name: 'Background motion' })
  const dialog = page.getByRole('dialog')
  const highlights = page.locator('.tile.focus-pair')
  const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
  const tile = (word, letter) => page.locator(`[data-word="${word}"] .tile`).nth(word.indexOf(letter))

  // A strip rotates independently of its button. Wait only for finite
  // transitions before using the tile as a pointer target.
  const settle = locator => locator.evaluate(async el => {
    const animations = el.getAnimations({ subtree: true })
    await Promise.allSettled(animations.filter(a => a.effect.getComputedTiming().iterations !== Infinity)
      .map(a => a.finished))
  })

  // Use the actual letter positions and native pointer capture, including a
  // continuous touch gesture on mobile. Playwright's touchscreen only taps.
  const cdp = mobile && await page.context().newCDPSession(page)
  async function drag(source, destination) {
    await settle(page.locator('.board'))
    const from = await center(source)
    const to = destination.boundingBox ? await center(destination) : destination
    if (!mobile) {
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps: 6 })
      await page.mouse.up()
      return
    }
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', from)
    await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
    await touch('touchMove', to)
    await touch('touchEnd')
  }

  await page.goto(url)
  await heading('First Light')
  assert.deepEqual(await highlights.allTextContents(), ['D', 'D'])
  await activate('Mute sound')
  await activate('How to play')
  await page.getByRole('dialog', { name: 'How to play' }).waitFor()
  assert(await guide.isChecked())
  assert(await motion.isChecked())
  await press(motion)
  assert(!(await motion.isChecked()))
  if (mobile) await activate('Got it')
  else await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })

  const initial = button('TIDE, across from row 1, column 1')
  if (mobile) await initial.tap()
  else {
    await initial.press('ArrowRight')
    await button('TIDE, across from row 1, column 2').waitFor()
    await page.keyboard.press('z')
    await initial.press('Enter')
  }
  await button(/^TIDE, down/).waitFor()
  await activate('Reset')
  await initial.waitFor()
  await activate('Undo')
  await button(/^TIDE, down/).waitFor()
  await activate('Reset')
  await settle(initial)

  const joined = button('TIDE, across from row 3, column 3')
  await drag(tile('TIDE', 'D'), tile('DRIFT', 'D'))
  await joined.waitFor()
  await page.reload()
  await joined.waitFor()
  assert.deepEqual(await highlights.allTextContents(), ['F', 'F'])
  await activate('How to play')
  assert(!(await motion.isChecked()), 'Background motion preference was lost on reload')
  await activate('Got it')
  await activate('Turn on sound')
  await drag(tile('FOAM', 'F'), tile('DRIFT', 'F'))
  await page.getByRole('dialog', { name: 'First Light' }).waitFor()
  const firstLine = 'At low tide, letters drift ashore in the foam.'
  assert.equal(await dialog.locator('.poem').getAttribute('aria-label'), firstLine)
  assert.deepEqual(await dialog.locator('[data-reveal]').allTextContents(), ['tide,', 'drift', 'foam.'])
  await activate('Next level')
  await heading('Early Riser')
  await page.reload()
  await heading('Early Riser')
  await button('Mute sound').waitFor()

  if (mobile) await page.setViewportSize({ width: 844, height: 390 })
  await activate('Levels')
  await heading('The Letter')
  assert.equal(await dialog.locator('.miniature').count(), 8)
  assert.match(await dialog.locator('[aria-current="step"]').textContent(), /Early Riser/)
  const completed = dialog.locator('[data-solved]')
  assert.equal(await completed.count(), 1)
  assert.equal(await completed.getAttribute('data-level'), '0')
  assert(await completed.getByLabel('Solved').isVisible())
  const fill = item => item.evaluate(el => getComputedStyle(el).backgroundColor)
  assert.notEqual(await fill(completed), await fill(dialog.locator('[data-level="2"]')))
  if (mobile) {
    const swipe = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await swipe('touchStart', { x: 520, y: 65 })
    await swipe('touchMove', { x: 445, y: 65 })
    await swipe('touchMove', { x: 295, y: 65 })
    await swipe('touchEnd')
  } else await page.keyboard.press('ArrowRight')
  await heading('Two Tickets')
  await activate('Previous chapter')
  await heading('The Letter')
  await activate('Journal')
  const verse = dialog.locator('p').filter({ hasText: firstLine })
  assert.equal(await verse.textContent(), firstLine)
  assert.deepEqual(await verse.locator('b').allTextContents(), ['tide', 'drift', 'foam'])
  await press(dialog.getByRole('button', { name: 'Levels', exact: true }))
  assert(await guide.isChecked())
  await press(guide)
  assert(!(await guide.isChecked()))

  await activate('Next chapter')
  await heading('Two Tickets')
  await activate(/Two of Us/)
  await heading('Two of Us')
  const anchor = button(/^LETTER, anchored/)
  assert(await anchor.isDisabled())
  await drag(tile('LETTER', 'L'), tile('GOT', 'G'))
  await drag(tile('GOT', 'G'), tile('LETTER', 'L'))
  assert(await anchor.isDisabled())
  assert(await button('Undo').isDisabled(), 'Moving an anchor or overlapping words must not change the board')

  await activate('Levels')
  await activate('Next chapter')
  await heading('In the Attic')
  await activate(/Local Weather/)
  await heading('Local Weather')
  // Start without an anchor. Drop W just beyond the center of B5, then
  // cross the second T in ATTIC and the A in SMALL to test automatic turns.
  const grid = await page.getByRole('group', { name: '9 by 9 word puzzle' }).boundingBox()
  assert(grid)
  await drag(tile('WEATHER', 'W'), { x: grid.x + grid.width * 2.04 / 9, y: grid.y + grid.height / 2 })
  await settle(button('WEATHER, across from row 5, column 2'))
  await drag(page.locator('[data-word="ATTIC"] .tile').nth(2), tile('WEATHER', 'T'))
  await settle(button('ATTIC, down from row 3, column 5'))
  await drag(tile('SMALL', 'A'), tile('ATTIC', 'A'))
  const weather = page.getByRole('dialog', { name: 'Local Weather' })
  await press(weather.getByRole('button', { name: 'Levels', exact: true }))

  await activate(/Return Post/)
  await heading('Return Post')
  await activate(/First Light Again/)
  await heading('First Light Again')
  assert.equal(await page.locator('[data-word]').count(), 6)
  for (let i = 0; i < 8; i++) {
    await activate('Hint')
    await button(/^Place \w+ here$/).waitFor()
    await activate('Place')
    await page.locator('.suggestion').waitFor({ state: 'detached' })
    if (await page.locator('.board-shell.solved').count()) break
  }
  await page.getByRole('dialog', { name: 'First Light Again' }).waitFor()
  await activate('Replay')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await heading('First Light Again')
  assert(await button('Undo').isDisabled())
  // Simulate a save from the earlier campaign. Its in-progress boards
  // after the tutorial must be discarded even if the piece counts match.
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save = JSON.parse(localStorage.getItem(key))
    delete save.edition
    save.current = 16
    localStorage.setItem(key, JSON.stringify(save))
  })
  await page.reload()
  await heading('Local Weather')
  await button('WEATHER, across from row 1, column 1').waitFor()
  assert(await button('Undo').isDisabled())
  await activate('Levels')
  assert(!(await guide.isChecked()))
  await page.getByText('3 puzzles solved').waitFor()
  assert.deepEqual(errors, [])
  await page.close()
  console.log((mobile ? 'Touch' : 'Desktop') + ' playthrough passed.')
}

// Isolate the production preview from running dev servers and existing dist files.
const outDir = await mkdtemp(join(tmpdir(), 'wordtide-test-'))
const config = { logLevel: 'error', build: { outDir } }
let server, browser
try {
  await build(config)
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })
  for (const mobile of [false, true]) await play(browser, server.resolvedUrls.local[0], mobile)
} finally {
  await browser?.close()
  await server?.close()
  await rm(outDir, { recursive: true, force: true })
}
