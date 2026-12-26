import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.env.LETTERDRIFT_URL || new URL('../Letterdrift.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })
const failures = []

async function play(touch) {
  const device = touch ? 'Touch' : 'Mouse'
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 850 },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: touch ? 2 : 1,
    offline: url.startsWith('file:'),
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => failures.push(device + ' ' + error.message))
  const board = page.locator('.board')
  const button = name => page.getByRole('button', { name, exact: true })
  const click = name => (touch ? button(name).tap() : button(name).click())
  const word = name => page.locator('[data-word="' + name + '"]')
  const cdp = touch && (await page.context().newCDPSession(page))
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })

  // Coordinates are measured from the centers of zero-based cells. Keep the
  // player's actual contact point independent of the moving letter's center.
  const grid = async () => {
    const box = await board.boundingBox()
    assert(box)
    const cell = box.width / 9
    return ([x, y]) => ({ x: box.x + (x + 0.5) * cell, y: box.y + (y + 0.5) * cell })
  }
  async function start(at) {
    if (touch) return send('touchStart', at)
    await page.mouse.move(at.x, at.y)
    await page.mouse.down()
  }
  const move = at => (touch ? send('touchMove', at) : page.mouse.move(at.x, at.y))
  const release = () => (touch ? send('touchEnd') : page.mouse.up())
  const drag = async (from, to) => {
    await start(from)
    await move(to)
    await release()
  }
  const settle = () =>
    board.evaluate(async el => {
      await Promise.allSettled(
        el
          .getAnimations({ subtree: true })
          .filter(a => a.effect.getComputedTiming().iterations !== Infinity)
          .map(a => a.finished),
      )
    })
  async function check(name, position, note) {
    await page.locator('.word.moving').waitFor({ state: 'detached' })
    const actual = await word(name).getAttribute('aria-label')
    if (actual !== name + ', ' + position) failures.push(device + ' ' + note + ' got ' + actual)
  }
  async function reset() {
    if (await button('Reset').isEnabled()) await click('Reset')
    await settle()
  }

  await page.goto(url)
  await click('Mute sound')
  await settle()
  const point = await grid()
  const tide = 'across from row 3, column 3'
  const begin = point([2, 0])
  const match = point([4, 2])
  async function grabMatch() {
    await start(begin)
    await move(match)
    await page.locator('[data-word="TIDE"].moving.snapped').waitFor()
  }

  // Grab I near its upper rim and release over the bottom of the upper arm.
  // Do this in a single move so a preceding frame cannot hide a missed drop.
  await drag(point([1, -0.35]), point([3, 2.38]))
  await check('TIDE', tide, 'off-center horizontal drop')
  await reset()

  await grabMatch()
  await move(point([4, 2.85]))
  await release()
  await check('TIDE', tide, 'slight movement after visible snap')
  await reset()

  await grabMatch()
  await move(point([4, 0]))
  await release()
  await check('TIDE', 'across from row 1, column 3', 'intentional move out of slot')
  await reset()

  // Cancel after the word reaches the preview. A quick retry at its
  // original spot must work even on a slow display.
  await grabMatch()
  await settle()
  if (touch) await send('touchCancel')
  else {
    await page.keyboard.press('Escape')
    await release()
  }
  await check('TIDE', 'across from row 1, column 1', 'cancelled drag')
  assert(await button('Reset').isDisabled(), 'Cancellation must not commit a move')

  // No delay between drops. The first word may still be landing.
  await drag(begin, match)
  await drag(point([5, 8]), point([4, 5]))
  await page.getByRole('dialog', { name: 'First Light' }).waitFor()
  await click('Next level')
  await page.getByRole('heading', { name: 'Early Riser' }).waitFor()
  await settle()

  // Hold A close to its right edge, then aim just inside the left edge of
  // the upright arm. CALL must turn even when the held letter isn't an L.
  const next = await grid()
  // The whole-word beacon must let the first letter stay under the finger
  // when the player slides CALL aside instead of turning it.
  await drag(next([5, 1]), next([1, 1]))
  await check('CALL', 'across from row 2, column 2', 'first letter under the whole-word guide')
  await reset()
  // A short pull down the hinge should work like tapping that same C.
  await drag(next([5, 1]), next([5, 1.38]))
  await check('CALL', 'down from row 2, column 6', 'short pull into aligned slot')
  await reset()
  await drag(next([6.35, 1]), next([4.62, 2.5]))
  await check('CALL', 'down from row 2, column 6', 'off-center turning drop')
  await reset()
  await drag(next([6, 1]), next([5, 2.5]))
  await check('CALL', 'down from row 2, column 6', 'centered turning drop')
  await reset()

  // The CALL hint crosses GULL at its first L. A drag starting on that
  // visible L belongs to GULL, even while the hint is clickable elsewhere.
  await click('Hint')
  await button('Place CALL here').waitFor()
  await settle()
  await drag(next([5, 4]), next([7, 6]))
  await check('GULL', 'across from row 7, column 6', 'grab through overlapping hint')
  await page.keyboard.press('Escape')
  await reset()

  // Pause an actual turn while the last L is still outside the destination
  // button. Pick it up at its painted center and park it under the pointer.
  const movingLetter = await word('CALL').evaluate(async el => {
    el.click()
    await new Promise(requestAnimationFrame)
    const turn = el
      .querySelector('.strip')
      .getAnimations()
      .find(a => a.transitionProperty === 'transform')
    if (!turn) throw new Error('Expected CALL to animate into the upper arm')
    turn.pause()
    turn.currentTime = turn.effect.getTiming().duration * 0.18
    const letter = el.querySelector('.tile:last-child').getBoundingClientRect()
    return { x: letter.x + letter.width / 2, y: letter.y + letter.height / 2 }
  })
  assert(movingLetter.x > next([5.5, 1]).x, 'The moving L must be outside the final column')
  await drag(movingLetter, next([8, 6]))
  await check('CALL', 'down from row 4, column 9', 'grab during rotation')
  await page.close()
}

try {
  await play(false)
  await play(true)
  assert.deepEqual(failures, [])
  console.log(
    'Mouse and touch drops passed, including edge grips, lift drift, parking, cancellation, quick joins, hints and turns.',
  )
} finally {
  await browser.close()
}
