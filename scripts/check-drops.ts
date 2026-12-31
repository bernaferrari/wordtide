import type { SavedProgress } from '../src/game/progress.ts'
import type { Pos } from '../src/game/types.ts'
import { buttons, readSave, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

declare const window: Window & { finishDrag: () => void }

const url = process.env.WORDTIDE_URL || process.env.LETTERDRIFT_URL || new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })
const failures: string[] = []

async function play(touch: boolean) {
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
  const button = buttons(page)
  const click = (name: string | RegExp) => (touch ? button(name).tap() : button(name).click())
  const word = (name: string) => page.locator('[data-word="' + name + '"]')
  const cdp = touch && (await page.context().newCDPSession(page))
  const send = touchEvents(cdp)

  // Coordinates are measured from the centers of zero-based cells. Keep the
  // player's actual contact point independent of the moving letter's center.
  const grid = async () => {
    const box = await board.boundingBox()
    assert(box)
    const cell = box.width / 9
    return ([x, y]: [number, number]) => ({ x: box.x + (x + 0.5) * cell, y: box.y + (y + 0.5) * cell })
  }
  async function start(at: Pos) {
    if (touch) return send('touchStart', at)
    await page.mouse.move(at.x, at.y)
    await page.mouse.down()
  }
  const move = (at: Pos) => (touch ? send('touchMove', at) : page.mouse.move(at.x, at.y))
  const release = () => (touch ? send('touchEnd') : page.mouse.up())
  const drag = async (from: Pos, to: Pos) => {
    await start(from)
    await move(to)
    await release()
  }
  const settle = () =>
    board.evaluate(async el => {
      await Promise.allSettled(
        el
          .getAnimations({ subtree: true })
          .filter(a => a.effect?.getComputedTiming().iterations !== Infinity)
          .map(a => a.finished),
      )
    })
  async function check(name: string, position: string, note: string) {
    await page.locator('.word.moving').waitFor({ state: 'detached' })
    const actual = await word(name).getAttribute('aria-label')
    if (actual !== name + ', ' + position) failures.push(device + ' ' + note + ' got ' + actual)
  }
  async function reset() {
    if (await button('Reset').isEnabled()) await click('Reset')
    await settle()
  }

  await page.goto(url + '?classic')
  await click('Mute sound')
  await settle()
  await click('Wordtide menu')
  await button('Create').waitFor()
  await click('Close')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  const point = await grid()
  const tide = 'across from row 3, column 3'
  const begin = point([2, 0])
  const match = point([4, 2])
  async function grabMatch() {
    await start(begin)
    await move(match)
    await page.locator('[data-word="TIDE"].moving.snapped').waitFor()
  }

  // A fast swipe can skip the magnet entirely between frames. Overshoot
  // the matching D, then grab the just-landed word before it settles.
  await drag(begin, point([4, 3.04]))
  await check('TIDE', tide, 'one-event overshoot')
  await drag(point([2, 2]), point([1, 2]))
  await check('TIDE', 'across from row 3, column 1', 'pull a crossing out to clear space')
  await reset()

  await drag(begin, match)
  await settle()
  await drag(point([2, 2]), point([2, -0.6]))
  await check('TIDE', 'across from row 1, column 3', 'release beyond top edge')
  await reset()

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

  // Reverse a snap that is halfway through its turn. Its painted end
  // should continue from that point instead of jumping to either axis.
  await start(next([6, 1]))
  await move(next([5, 2.5]))
  const freeze = (elapsed: number) =>
    word('CALL').evaluate((el, ms) => {
      const animations = el.getAnimations({ subtree: true }).filter(a => a.id === 'word-turn')
      if (!animations.length) throw new Error('Missing turn')
      for (const a of animations) {
        a.pause()
        a.currentTime = ms
      }
      const r = el.querySelector('.tile:last-child')!.getBoundingClientRect()
      return [r.x + r.width / 2, r.y + r.height / 2]
    }, elapsed)
  await page.locator('[data-word="CALL"].moving.snapped').waitFor()
  const before = await freeze(28)
  await move(next([3, 1]))
  await page.locator('[data-word="CALL"].moving:not(.snapped)').waitFor()
  const after = await freeze(0)
  assert(Math.hypot(after[0] - before[0], after[1] - before[1]) < 2, device + ' jumped on reversal')
  await word('CALL').evaluate(el => {
    for (const a of el.getAnimations({ subtree: true })) if (a.id === 'word-turn') a.play()
  })
  await release()
  await check('CALL', 'across from row 2, column 3', 'interrupt a turn and let go')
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
    if (!(el instanceof HTMLElement)) throw Error('Expected a clickable word')
    el.click()
    await new Promise(requestAnimationFrame)
    const turn = el
      .querySelector('.strip')!
      .getAnimations()
      .find(a => a.id === 'word-turn')
    if (!turn) throw new Error('Expected CALL to animate into the upper arm')
    turn.pause()
    turn.currentTime = Number(turn.effect!.getComputedTiming().duration) * 0.18
    const letter = el.querySelector('.tile:last-child')!.getBoundingClientRect()
    return { x: letter.x + letter.width / 2, y: letter.y + letter.height / 2 }
  })
  assert(movingLetter.x > next([5.5, 1]).x, 'The moving L must be outside the final column')
  await drag(movingLetter, next([8, 6]))
  await check('CALL', 'down from row 4, column 9', 'grab during rotation')
  // Dawn has several equally long slots. Model a browser that reports
  // the original coordinates at lift, then one that loses capture.
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const progress: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    progress.current = 41
    progress.games[41] = {
      history: [],
      board: [
        { x: 2, y: 6, vertical: false },
        { x: 2, y: 0, vertical: false },
        { x: 1, y: 1, vertical: true },
        { x: 1, y: 8, vertical: false },
      ],
    }
    progress.games[41].history = [progress.games[41].board]
    localStorage.setItem(key, JSON.stringify(progress))
  })
  await page.reload()
  await page.getByRole('heading', { name: 'Dawn' }).waitFor()
  await settle()
  const dawn = await grid()
  const from = dawn([3, 0])
  const watchLift = async (mode: 'stale' | 'lost') => {
    await page.evaluate(mode => {
      window.addEventListener(
        'pointerdown',
        e => {
          const source = e.target
          if (!source) throw Error('Missing pointer target')
          const pointerId = e.pointerId
          window.finishDrag = () => {
            if (mode === 'stale') {
              source.dispatchEvent(
                new PointerEvent('pointerup', {
                  bubbles: true,
                  pointerId,
                  pointerType: e.pointerType,
                  clientX: e.clientX,
                  clientY: e.clientY,
                }),
              )
            } else {
              for (const el of document.querySelectorAll('.board, .word')) {
                if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId)
              }
            }
          }
        },
        { once: true, capture: true },
      )
    }, mode)
  }
  await watchLift('stale')
  await start(from)
  await move(dawn([4, 2]))
  await page.locator('[data-word="GONE"].moving.snapped').waitFor()
  await page.evaluate(() => window.finishDrag())
  await release()
  await check('GONE', 'across from row 3, column 4', 'keep highlighted slot on stale lift')
  await settle()
  await watchLift('lost')
  await start(dawn([4, 2]))
  await move(dawn([4, 4]))
  await page.evaluate(() => window.finishDrag())
  await move(dawn([4.1, 4]))
  await release()
  await check('GONE', 'across from row 5, column 4', 'finish after lost capture')
  // Recreate First Light Again with TIDE and PAPER stacked along the
  // lower edge. Both can wait below the board without touching a control.
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    save.current = 47
    save.games[47] = {
      history: [],
      board: [
        [0, 7],
        [7, 0, 1],
        [2, 2],
        [8, 6, 1],
        [2, 4, 1],
        [1, 8],
        [0, 0],
      ].map(([x, y, v]) => ({ x, y, vertical: !!v })),
    }
    save.games[47].history = [save.games[47].board]
    localStorage.setItem(key, JSON.stringify(save))
  })
  await page.reload()
  await page.getByRole('heading', { name: 'First Light Again' }).waitFor()
  await settle()
  const bottom = await grid()
  await drag(bottom([3, 8]), bottom([4, 10]))
  await check('PAPER', 'across from row 11, column 3', 'park in lower row')
  await drag(bottom([2, 7]), bottom([4, 9]))
  await check('TIDE', 'across from row 10, column 3', 'park in upper row')
  await page.reload()
  await page.getByRole('heading', { name: 'First Light Again' }).waitFor()
  await settle()
  await check('PAPER', 'across from row 11, column 3', 'keep parked position on reload')
  const paper = await word('PAPER').boundingBox()
  const controls = await page.locator('.guidance').boundingBox()
  assert(paper && controls)
  assert(paper.y + paper.height < controls.y)
  await drag(bottom([4, 10]), bottom([3, 8]))
  await check('PAPER', 'across from row 9, column 2', 'retrieve PAPER')
  await click('Undo')
  await settle()
  await check('PAPER', 'across from row 11, column 3', 'undo return to board')
  await drag(bottom([2, 9]), bottom([0, 7]))
  await check('TIDE', 'across from row 8, column 1', 'retrieve TIDE')
  // Neither orientation nor a crossing should require parking a word.
  // Put REACH and BEACH in each other's slots on Eleven Fifty. An earlier
  // board in the history marks this as play, so it isn't dealt again.
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    save.current = 29
    const board = [
      { x: 2, y: 5, vertical: false },
      { x: 5, y: 2, vertical: true },
      { x: 8, y: 6, vertical: true },
      { x: 0, y: 0, vertical: true },
    ]
    save.games[29] = { board, history: [board] }
    localStorage.setItem(key, JSON.stringify(save))
  })
  await page.reload()
  await word('REACH').waitFor()
  await settle()
  const beach = await grid()
  const reachHome = 'across from row 6, column 3'
  const beachHome = 'down from row 3, column 6'
  await start(beach([3, 5]))
  await page.locator('[data-word="BEACH"].exchangeable').waitFor()
  await move(beach([5, 3]))
  await page.locator('[data-word="BEACH"][data-exchange="across"]').waitFor()
  await settle()
  const displaced = await word('BEACH').locator('.tile').first().boundingBox()
  assert(displaced)
  const home = beach([2, 5])
  assert(Math.abs(displaced.x + displaced.width / 2 - home.x) < 1)
  assert(Math.abs(displaced.y + displaced.height / 2 - home.y) < 1)
  await move(beach([3, 5]))
  await page.locator('[data-exchange]').waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await release()
  await settle()
  await check('REACH', reachHome, 'cancel exchange')
  await check('BEACH', beachHome, 'restore partner')
  assert.equal(await page.locator('.exchangeable').count(), 0)
  assert.equal((await page.evaluate(readSave, 'wordtide.progress.1')).games[29].history.length, 1)

  await drag(beach([2, 5]), beach([5, 4]))
  await settle()
  await check('REACH', beachHome, 'quick horizontal to vertical exchange')
  await check('BEACH', reachHome, 'quick vertical to horizontal exchange')
  await page.reload()
  await word('REACH').waitFor()
  await check('REACH', beachHome, 'saved exchange')
  await click('Undo')
  await settle()
  await check('REACH', reachHome, 'undo exchange')
  await check('BEACH', beachHome, 'undo partner')
  assert.equal((await page.evaluate(readSave, 'wordtide.progress.1')).games[29].history.length, 1)
  await start(beach([5, 2]))
  await move(beach([4, 5]))
  await page.locator('[data-word="REACH"][data-exchange="down"]').waitFor()
  await release()
  await settle()
  await check('REACH', beachHome, 'drop after visible exchange')
  await check('BEACH', reachHome, 'drop after visible exchange')
  assert.equal(await page.locator('[data-exchange]').count(), 0)
  await page.close()
}

try {
  await play(false)
  await play(true)
  assert.deepEqual(failures, [])
  console.log(
    'Mouse and touch drops passed, including edge grips, lift drift, parking, cancellation, quick joins, hints, turns and swaps.',
  )
} finally {
  await browser.close()
}
