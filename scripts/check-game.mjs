import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'

async function center(locator) {
  const box = await locator.boundingBox()
  assert(box, 'Missing tile or obstacle')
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
  const highlights = page.locator('.tile.focus-pair')
  const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
  const tile = (word, letter) => page.locator(`[data-word="${word}"] .tile`).nth(word.indexOf(letter))

  // Use the actual letter positions and native pointer capture, including a
  // continuous touch gesture on mobile. Playwright's touchscreen only taps.
  const cdp = mobile && await page.context().newCDPSession(page)
  async function drag(source, destination) {
    const from = await center(source)
    const to = await center(destination)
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
  if (mobile) await activate('Got it')
  else await page.keyboard.press('Escape')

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
  await initial.click({ trial: true }) // Wait for the tiles to settle after rotation.

  const joined = button('TIDE, across from row 3, column 3')
  await drag(tile('TIDE', 'D'), tile('DRIFT', 'D'))
  await joined.waitFor()
  await page.reload()
  await joined.waitFor()
  assert.deepEqual(await highlights.allTextContents(), ['F', 'F'])
  await activate('Turn on sound')
  await drag(tile('FOAM', 'F'), tile('DRIFT', 'F'))
  await page.getByRole('dialog', { name: 'First Light' }).waitFor()
  await activate('Next level')
  await heading('Early Riser')
  await page.reload()
  await heading('Early Riser')
  await button('Mute sound').waitFor()

  if (mobile) await page.setViewportSize({ width: 844, height: 390 })
  await activate('Levels')
  await page.getByText(/^1 of \d+ puzzles solved$/).waitFor()
  await activate('Journal')
  const verse = page.locator('.journal p').first()
  assert.equal(await verse.textContent(), 'On the turning tide, ribbons of foam drift out to sea.')
  assert.deepEqual(await verse.locator('b').allTextContents(), ['tide', 'foam', 'drift'])
  await page.getByRole('dialog').getByRole('button', {name: 'Levels', exact: true}).click()
  assert(await guide.isChecked())
  await press(guide)
  assert(!(await guide.isChecked()))
  await activate('Next chapter')
  await activate('Next chapter')
  await activate(/Slow Dance/)
  await heading('Slow Dance')
  assert(await button(/^KELP, anchored/).isDisabled())
  await drag(tile('BEAT', 'E'), page.getByRole('img', { name: 'Rock' }).nth(3))
  await page.getByText(/reef is in the way/i).waitFor()
  assert(await button('Undo').isDisabled(), 'Dropping onto a rock must not change the board')

  for (let i = 0; i < 8; i++) {
    await activate('Hint')
    await button(/^Place \w+ here$/).waitFor()
    await activate('Place')
    await page.locator('.suggestion').waitFor({ state: 'detached' })
    if (await page.locator('.board-shell.solved').count()) break
  }
  await page.getByRole('dialog', { name: 'Slow Dance' }).waitFor()
  await activate('Replay')
  await heading('Slow Dance')
  assert(await button('Undo').isDisabled())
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
