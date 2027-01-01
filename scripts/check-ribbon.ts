import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { center, touchEvents } from './browser.ts'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const root = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    offline: root.startsWith('file:'),
    reducedMotion: 'no-preference',
  })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.goto(root + '?curiosities=29')
  const stream = page.locator('[data-strip="0"]')
  await stream.waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'))
  const cell = (n: number) => page.locator('[data-cell-id="' + n + '"]')
  const dock = await center(stream)
  const upper = await center(cell(2))
  const lower = await center(cell(20))
  const ribbon = page.locator('.cg-ribbon')
  const guides = page.locator('.cg-track[data-guide]')
  const target = page.locator('.cg-track[data-guide="target"]')
  const lamps = page.locator('.cg-lamps[data-lit]')
  const glyph = ribbon.locator('span').nth(2)
  const move = ({ x, y }: { x: number; y: number }) => page.mouse.move(x, y)
  const step = async (ms: number) => {
    await page.clock.runFor(ms)
    return center(glyph)
  }
  await move(dock)
  await page.mouse.down()
  await move(lower)
  const start = await step(16)
  assert(start.y > lower.y + 30, 'First frame should lift from the drawer')
  const opening = await step(48)
  assert(opening.y < start.y && opening.y > lower.y)
  assert.equal(await page.locator('.cg-play > [role=status]').textContent(), '')
  assert.equal(await guides.count(), 2, 'Both routes stay visible when the word snaps')
  assert.equal(await target.count(), 1)
  assert.equal(await lamps.count(), 0, 'Hovering should not light a finished bridge')
  const node = await glyph.elementHandle()
  await move(upper)
  const up = await step(64)
  assert(up.y < lower.y && up.y > upper.y)
  assert.equal(await guides.count(), 2)
  assert.equal(await cell(20).evaluate(el => el.classList.contains('cg-fit')), true)
  await move(lower)
  const reversal = await step(16)
  assert(Math.abs(reversal.y - up.y) < 45, 'Changing targets should preserve velocity')
  assert(await glyph.evaluate((el, old) => el === old, node), 'Keep the same glyph while reversing')
  await page.mouse.up()
  await page.clock.runFor(16)
  assert.equal(await target.count(), 1, 'Keep the landing visible until the spring settles')
  assert.equal(await lamps.count(), 0)
  await page.clock.runFor(444)
  assert.equal(await guides.count(), 0)
  assert.equal(await lamps.count(), 1)
  assert.equal(await ribbon.count(), 0)
  assert.equal(await cell(20).textContent(), 'R')

  // Catch a returning word before it reaches the drawer and pull it to the upper bridge.
  await move(lower)
  await page.mouse.down()
  await move(dock)
  await page.mouse.up()
  const caught = await step(48)
  await move(caught)
  assert(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('.cg-ribbon'), caught))
  await page.mouse.down()
  await move(upper)
  const resumed = await step(16)
  assert(Math.abs(resumed.y - caught.y) < 65, 'A second grab starts at the visible strip')
  await page.mouse.up()
  await page.clock.runFor(500)
  assert.equal(await cell(2).textContent(), 'R')
  assert.equal(await ribbon.count(), 0)
  assert.equal(await page.locator('[data-arrival],[data-away]').count(), 0)
  // Moving across the river should not collapse the word to a drawer pill.
  await move(upper)
  await page.mouse.down()
  await move({ x: upper.x, y: (upper.y + lower.y) / 2 })
  await page.clock.runFor(340)
  assert.equal(await guides.count(), 2)
  assert.equal(await target.count(), 0, 'Neither route is selected in the gap')
  const letters = await ribbon.locator('span').evaluateAll(els => els.map(e => e.getBoundingClientRect()))
  const board = await page.locator('.cg-matrix').boundingBox()
  assert(board)
  assert(letters.at(-1)!.x - letters[0].x > board.width * 0.72, 'Stay open between bridges')
  assert(
    letters.every(letter => Math.abs(letter.y - letters[0].y) < 1),
    'The ends should settle level with the middle',
  )
  await move(lower)
  await page.mouse.up()
  await page.clock.runFor(480)
  assert.equal(await lamps.count(), 1)
  assert.equal(await cell(20).textContent(), 'R')
  await page.mouse.click(lower.x, lower.y)
  await page.clock.runFor(48)
  assert.equal(await ribbon.textContent(), 'STREAM', 'Tapping a placed word should carry it back to the drawer')
  await page.clock.runFor(470)
  assert.equal(await ribbon.count(), 0)
  assert.equal(await stream.textContent(), 'STREAM')
  // Returning from the lower row uncovers the pointer. The upper
  // keyboard preview must stay selected until the player moves the mouse.
  await page.mouse.click(dock.x, dock.y)
  await move(lower)
  await page.mouse.click(lower.x, lower.y)
  await page.clock.runFor(440)
  await page.mouse.click(lower.x, lower.y)
  await page.clock.runFor(32)
  await stream.press('ArrowUp')
  await page.clock.runFor(350)
  await stream.press('Enter')
  assert.equal(await cell(2).textContent(), 'S')
  // High tide starts with a row of three above another three. Removing
  // two bottom words used to sweep SAIL diagonally across ROPE's hit area.
  await page.goto(root + '?curiosities=9')
  await page.locator('[data-strip="0"]').waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const finishDrawer = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter(a => a.id === 'drawer')
        .forEach(a => a.finish()),
    )
  for (const i of [0, 1]) {
    const strip = page.locator('[data-strip="' + i + '"]')
    await strip.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await finishDrawer()
  }
  const order = await page.locator('.cg-strip button').allTextContents()
  assert.deepEqual(order, ['ROPE', 'SAIL', 'EVIL', 'TOP'])
  // An offset grip stays under the same finger in both motion modes.
  await page.goto(root + '?curiosities=17')
  const area = page.locator('[data-strip="1"]')
  await area.waitFor()
  await page.evaluate(() =>
    document
      .getAnimations()
      .filter(a => a.effect?.getTiming().iterations === 1)
      .forEach(a => a.finish()),
  )
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.clock.runFor(500)
  const touch = touchEvents(await page.context().newCDPSession(page))
  // Chromium coalesces real touch input even while the animation clock
  // is paused. Wait for the sample before advancing the spring.
  async function dragTouch(point: { x: number; y: number }) {
    await page.evaluate(() => {
      document.addEventListener(
        'pointermove',
        () => {
          document.documentElement.dataset.moved = 'yes'
        },
        { once: true },
      )
      delete document.documentElement.dataset.moved
    })
    await touch('touchMove', point)
    await page.locator('html[data-moved]').waitFor({ state: 'attached' })
  }
  // Before the tap threshold the original surface already follows the
  // finger. The moving strip inherits its paint, type and full width.
  const strip = area.locator('..')
  const dockBox = (await strip.boundingBox())!
  const down = await center(area)
  const material = await strip.evaluate(el => getComputedStyle(el).backgroundImage)
  const weight = await area.evaluate(el => getComputedStyle(el).fontWeight)
  await touch('touchStart', down)
  await dragTouch({ x: down.x, y: down.y - 6 })
  assert((await center(strip)).y < down.y - 2)
  assert.equal(await ribbon.count(), 0, 'A small movement can still be a tap')
  await touch('touchCancel')
  const halfway = await strip.evaluate(el => {
    const motion = el.getAnimations().find(a => a instanceof Animation && !(a instanceof CSSTransition))!
    motion.pause()
    motion.currentTime = 32
    const box = el.getBoundingClientRect()
    motion.finish()
    return box.y + box.height / 2
  })
  assert(halfway > down.y - 4.5 && halfway < down.y - 0.5, 'Ease back even below the drag threshold')
  assert(Math.abs((await center(strip)).y - down.y) < 1)
  await touch('touchStart', down)
  await dragTouch({ x: down.x, y: down.y - 13 })
  const band = ribbon.locator('.cg-band')
  assert.equal(await band.evaluate(el => getComputedStyle(el).backgroundImage), material)
  assert.equal(await glyph.evaluate(el => getComputedStyle(el).fontWeight), weight)
  assert(Math.abs((await band.boundingBox())!.width - dockBox.width) < 1)
  assert((await center(band)).y < down.y - 5)
  const dockLift = down.y - (await center(band)).y
  await page.clock.runFor(48)
  assert((await band.boundingBox())!.width > dockBox.width * 0.9, 'Lift before narrowing')
  assert((await center(band)).y < down.y - 9)
  await page.clock.runFor(220)
  assert((await band.boundingBox())!.width > dockBox.width * 0.95, 'A short pull must not shrink over time')
  const beforeDrop = await center(band)
  await touch('touchEnd')
  assert(Math.abs((await center(band)).y - beforeDrop.y) < 0.5)
  await page.clock.runFor(48)
  const returning = await center(band)
  assert(returning.y > beforeDrop.y && returning.y < down.y - 1, 'Settle gently back into the drawer')
  assert(await strip.evaluate(el => el.hasAttribute('data-away')), 'Keep the drawer space until the word returns')
  assert.equal(await ribbon.evaluate(el => el.style.opacity), '1')
  await page.clock.runFor(400)
  assert.equal(await ribbon.count(), 0)
  assert(Math.abs((await center(strip)).y - down.y) < 1)
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion })
    for (const fraction of [0.25, 0.75]) {
      const box = (await area.boundingBox())!
      const from = { x: box.x + box.width * fraction, y: box.y + box.height / 2 }
      const finger = { x: 195, y: from.y - 48 }
      await touch('touchStart', from)
      await touch('touchMove', finger)
      await page.clock.runFor(300)
      const carried = page.locator(reducedMotion === 'reduce' ? '.cg-floating' : '.cg-ribbon .cg-band')
      const bounds = (await carried.boundingBox())!
      const width = bounds.width
      const point = await center(carried)
      assert(Math.abs(point.y - finger.y) < 1, 'The strip should stay at touch height')
      assert(Math.abs(point.x + width * (fraction - 0.5) - finger.x) < 2, 'Keep the pickup point')
      await touch('touchCancel')
      await page.clock.runFor(400)
    }
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // Sample the very next frame during a continuous slide, including
  // reversals at the seam. Waiting for the springs to settle hides lag.
  const card = page.locator('[data-strip="0"]')
  const reflection = page.locator('.cg-reflection')
  const a = await center(cell(5))
  const spacing = (await center(cell(10))).y - a.y
  const slideCard = (t: number, start = a) => dragTouch({ x: start.x + spacing, y: start.y + t * spacing })
  await touch('touchStart', await center(card))
  await slideCard(0)
  await page.clock.runFor(400)
  const crossing = ribbon.locator('span[data-crossing]')
  for (const t of [0.05, 0.15, 0.25, 0.35, 0.45, 0.49, 0.52, 0.48, 0.56, 0.75, 1, 0.8, 0.51, 0.48, 0.45, 0.2, 0]) {
    await slideCard(t)
    await page.clock.runFor(16)
    const y = (await center(band)).y - a.y
    const x = (await center(reflection)).x - a.x
    assert(Math.abs(y - x) < 1, `CARD split at ${t}: row ${y}, column ${x}`)
    assert(Math.abs(y - spacing * t) < 1, `CARD followed ${spacing * t}px of travel with ${y}px`)
  }
  await slideCard(1)
  assert.equal(await crossing.textContent(), 'A', 'Keep A highlighted until the row actually moves')
  await page.clock.runFor(320)
  assert.equal(await crossing.textContent(), 'R')
  await slideCard(0)
  assert.equal(await crossing.textContent(), 'R', 'Reversing must not flash the destination crossing')
  await page.clock.runFor(320)
  assert.equal(await crossing.textContent(), 'A')
  // Once caught, neither arm may hold CARD past the edge of the grid.
  // Leave by a few pixels, then come back in with the same finger.
  const gridBox = (await page.locator('.cg-matrix').boundingBox())!
  for (const point of [
    { x: gridBox.x - 3, y: a.y },
    { x: gridBox.x + gridBox.width + 3, y: a.y },
    { x: a.x, y: gridBox.y - 3 },
    { x: a.x, y: gridBox.y + gridBox.height + 3 },
  ]) {
    await dragTouch(point)
    await page.clock.runFor(320)
    assert((await band.boundingBox())!.width < spacing * 2, 'Fold CARD immediately outside the square')
    assert(await reflection.evaluate(el => Number(el.style.opacity) < 0.01))
    const held = await center(band)
    assert(Math.hypot(held.x - point.x, held.y - point.y) < 1, 'Keep following the finger in the narrow side gutters')
    await slideCard(0)
    await page.clock.runFor(320)
    assert(Math.abs((await center(band)).y - a.y) < 1)
    assert(await reflection.evaluate(el => Number(el.style.opacity) > 0.99))
  }
  // A release just across the seam should choose the nearer row,
  // including when the return trip starts with CARD already on the grid.
  await slideCard(0.52)
  await touch('touchEnd')
  await page.clock.runFor(500)
  assert.equal(await cell(8).textContent(), 'C')
  // The dock has one fewer row now. Finish its layout animation before
  // measuring the new board position under the paused clock.
  await finishDrawer()
  const placedA = await center(cell(5))
  await touch('touchStart', await center(cell(10)))
  await slideCard(0.85, placedA)
  await page.clock.runFor(200)
  assert(Math.abs((await center(band)).y - placedA.y - ((await center(reflection)).x - placedA.x)) < 1)
  await slideCard(0.48, placedA)
  await touch('touchEnd')
  await page.clock.runFor(500)
  assert.equal(await cell(4).textContent(), 'C')
  // Take the C at the top of the reflected column. Even off centre,
  // crossing the seam should line up both arms with the touched column.
  const topC = await center(cell(1))
  for (const offset of [0, 0.32]) {
    const gripX = topC.x + spacing * offset
    await touch('touchStart', { x: gripX, y: topC.y })
    for (const t of [0.2, 0.3, 0.42, 0.56, 0.65, 0.45]) {
      const x = gripX + spacing * t
      await dragTouch({ x, y: topC.y + t * 9 })
      await page.clock.runFor(t === 0.2 ? 208 : 16)
      assert(Math.abs((await center(reflection)).x - x) < 1, 'Follow the grabbed column')
      assert(Math.abs((await center(band)).y - placedA.y - (x - topC.x)) < 1, 'Move the matching row with it')
    }
    await touch('touchCancel')
    await page.clock.runFor(500)
  }
  const left = await center(cell(4))
  await touch('touchStart', left)
  await dragTouch({ x: left.x - spacing / 2 - 3, y: left.y })
  assert(await page.locator('.cg-rack[data-return]').count(), 'Offer a return at the side edge')
  await touch('touchEnd')
  await page.clock.runFor(500)
  await finishDrawer()
  assert(await card.isVisible(), 'Dropping outside the grid should put the placed word back in the dock')
  await touch('touchStart', await center(area))
  const lowerRow = await center(cell(13)),
    secondRow = await center(cell(5))
  await touch('touchMove', lowerRow)
  await page.clock.runFor(300)
  const column = await reflection.elementHandle()
  let lastY = (await center(glyph)).y
  for (let n = 1; n <= 16; n++) {
    await dragTouch({ x: secondRow.x, y: lowerRow.y + ((secondRow.y - lowerRow.y) * n) / 16 })
    await page.clock.runFor(32)
    assert.equal(await ribbon.evaluate(el => el.style.opacity), '1')
    assert(await reflection.evaluate((el, original) => el === original && Number(el.style.opacity) > 0.95, column))
    const y = (await center(glyph)).y
    assert(Math.abs(lastY - y) < 30, 'The row should glide across cell boundaries')
    lastY = y
  }
  await page.clock.runFor(200)
  assert(Math.abs((await center(glyph)).y - secondRow.y) < 1)
  await touch('touchEnd')
  let opacity = 1
  for (let n = 0; n < 22; n++) {
    await page.clock.runFor(16)
    const next = await ribbon.evaluateAll(els => Number((els[0] as HTMLElement | undefined)?.style.opacity ?? 0))
    assert(next <= opacity, 'The strip must not flash back during drawer reflow')
    opacity = next
  }
  assert.equal(opacity, 0)
  for (const path of [
    [4, 5, 6, 7],
    [1, 5, 9, 13],
  ]) {
    const letters = await Promise.all(path.map(k => cell(k).textContent()))
    assert.equal(letters.join(''), 'AREA')
  }
  // With AREA and DART down, REAR has just one legal row and column.
  // Enter through the R on DART, then brush the edge in both directions.
  const dart = page.locator('[data-strip="3"]')
  const rear = page.locator('[data-strip="2"]')
  await touch('touchStart', await center(dart))
  await touch('touchMove', await center(cell(15)))
  await touch('touchEnd')
  await page.clock.runFor(500)
  const shared = await center(cell(14))
  const correct = await center(cell(10))
  const pitch = shared.y - correct.y
  const rearDock = await center(rear)
  await touch('touchStart', rearDock)
  // Compare both surfaces in units of their short side. A free strip
  // has a semicircle at each end. Only outside board corners keep it.
  const corners = () =>
    ribbon.evaluate(el => {
      const band = getComputedStyle(el.querySelector('.cg-band')!)
      const echo = getComputedStyle(el.querySelector('.cg-reflection')!)
      const height = (r: string) => parseFloat(r.split(' ').at(-1)!)
      return {
        top: height(band.borderTopLeftRadius),
        bottom: height(band.borderBottomLeftRadius),
        reflected: parseFloat(echo.borderTopLeftRadius),
      }
    })
  const edge = { x: shared.x, y: shared.y + pitch * 0.55 }
  await dragTouch(edge)
  await page.clock.runFor(240)
  let rearY = (await center(glyph)).y
  assert(Math.abs(rearY - edge.y) < 1, 'Keep REAR under the finger until it enters the board')
  let radius = (await corners()).top
  assert(radius > 49)
  await dragTouch(shared)
  for (let i = 0; i < 16; i++) {
    await page.clock.runFor(16)
    const { top, reflected } = await corners()
    assert(Math.abs(top - radius) < 10, 'The caps should flatten progressively')
    assert(Math.abs(top - reflected) < 0.1, 'The row and column should change shape together')
    radius = top
    const y = (await center(glyph)).y
    assert(Math.abs(y - rearY) < 0.42 * pitch, 'Ease into the crossing without jumping a row')
    rearY = y
    const pos = await center(reflection)
    assert(Math.abs(pos.x - shared.x) < 1, 'The reflection should enter on the matching R')
    assert(Math.abs(pos.y - (correct.y - pitch / 2)) < 1, 'Keep the column inside the board')
  }
  assert(radius > 10 && radius < 25, 'Keep a soft corner while hovering')
  assert(await ribbon.evaluate(el => el.hasAttribute('data-aligned')))
  assert.deepEqual(await ribbon.locator('span[data-crossing]').allTextContents(), ['E', 'A', 'R'])
  assert.deepEqual(await reflection.locator('i[data-crossing]').allTextContents(), ['E', 'R'])
  for (const [dx, dy] of [
    [0, 0.9],
    [0, 0.83],
    [0, 0.6],
    [0.6, 0.7],
    [1, 1],
    [1, 0.8],
    [0, 0.55],
    [0, 0.9],
    [0, 1],
  ]) {
    await dragTouch({ x: correct.x + dx * pitch, y: correct.y + dy * pitch })
    await page.clock.runFor(96)
    assert(Math.abs((await center(glyph)).y - correct.y) < 1, 'REAR must not drift into DART')
    assert(Math.abs((await center(reflection)).x - shared.x) < 1)
    assert(await reflection.evaluate(el => Number(el.style.opacity) > 0.95))
  }
  await dragTouch(rearDock)
  await page.clock.runFor(48)
  const rounding = (await corners()).top
  assert(rounding > radius && rounding < 49, 'Round the caps gradually on the way out')
  await dragTouch(shared)
  assert(Math.abs((await corners()).top - rounding) < 0.1, 'A reversal keeps the current shape')
  await page.clock.runFor(300)
  await dragTouch(rearDock)
  await page.clock.runFor(360)
  assert(await reflection.evaluate(el => Number(el.style.opacity) < 0.01), 'Pull away to release the snap')
  await touch('touchEnd')
  await page.clock.runFor(500)
  assert.equal(await rear.count(), 1)
  // Carry REAR by its E to the same point below the grid, then cross
  // DART, settle over REAR and pull away again. Replay after placing it.
  const placed = await center(cell(9))
  const pull = (rows: number) => dragTouch({ x: placed.x, y: placed.y + rows * pitch })
  async function roundTrip(from: { x: number; y: number }) {
    // Start each sample at the same point in the browser's frame cycle.
    await page.clock.runFor(16 - ((await page.evaluate(() => performance.now())) % 16))
    await touch('touchStart', from)
    await pull(2.1)
    await page.clock.runFor(480)
    const samples = []
    for (const rows of [0.94, 0, 0.65, 2.1, 0.94]) {
      await pull(rows)
      for (const ms of [32, 64, 192]) {
        await page.clock.runFor(ms)
        const box = (await band.boundingBox())!
        samples.push({
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          radius: (await corners()).top,
          reflection: await reflection.evaluate(el => Number(el.style.opacity) * 100),
          weight: await glyph.evaluate(el => Number(getComputedStyle(el).fontWeight)),
        })
      }
    }
    await touch('touchCancel')
    await page.clock.runFor(500)
    return samples
  }
  const rearBox = (await rear.boundingBox())!
  const fromDock = await roundTrip({ x: rearBox.x + rearBox.width * 0.375, y: rearDock.y })
  await touch('touchStart', await center(rear))
  await dragTouch(shared)
  await touch('touchEnd')
  await page.clock.runFor(500)
  const row = async (n: number) => (await Promise.all([0, 1, 2, 3].map(k => cell(n * 4 + k).textContent()))).join('')
  assert.equal(await row(2), 'REAR')
  assert.equal(await row(3), 'DART')
  const fromGrid = await roundTrip(placed)
  for (const [i, frame] of fromGrid.entries()) {
    for (const key of Object.keys(frame) as (keyof typeof frame)[]) {
      assert(
        Math.abs(frame[key] - fromDock[i][key]) < 1.5,
        `REAR frame ${i} ${key} differed by origin: ${frame[key]} vs ${fromDock[i][key]}`,
      )
    }
  }
  // Pick up the placed REAR. Its crossings should survive the very first
  // frame and the corners should ease back out from their flush position.
  const startRear = await center(cell(8))
  const r = cell(8).locator('.cg-letter')
  await touch('touchStart', startRear)
  await dragTouch({ x: startRear.x, y: startRear.y - 6 })
  const nudged = await center(r)
  assert(Math.abs(nudged.y - startRear.y + 4.5) < 0.5, 'The grid should follow the same small nudge as the dock')
  assert.equal(await ribbon.count(), 0)
  await dragTouch({ x: startRear.x, y: startRear.y - 13 })
  const gridLift = startRear.y - (await center(ribbon.locator('span').first())).y
  assert(Math.abs(gridLift - dockLift) < 0.5, 'Keep the same pickup displacement as the dock')
  await touch('touchCancel')
  await page.clock.runFor(500)
  assert(Math.abs((await center(r)).y - startRear.y) < 0.5)
  await touch('touchStart', startRear)
  await dragTouch({ x: startRear.x + 15, y: startRear.y })
  await page.clock.runFor(16)
  const firstFrame = await band.evaluate(el => Number(el.style.opacity))
  assert(firstFrame < 0.5)
  await touch('touchEnd')
  for (let i = 0; i < 5; i++) {
    assert((await band.evaluate(el => Number(el.style.opacity))) <= firstFrame, 'An early release must not flash')
    await page.clock.runFor(16)
  }
  await page.clock.runFor(400)
  assert.equal(await row(2), 'REAR')
  await touch('touchStart', startRear)
  await dragTouch({ x: startRear.x + 15, y: startRear.y })
  assert((await corners()).top < 1)
  assert.equal(await band.evaluate(el => el.style.opacity), '0', 'Start with the original crossing colours')
  const startX = (await center(band)).x
  for (let n = 0; n < 5; n++) {
    assert(await ribbon.evaluate(el => el.hasAttribute('data-aligned')))
    await page.clock.runFor(16)
  }
  assert((await center(band)).x > startX + 1, 'A placed word responds to the first pull')
  assert(await band.evaluate(el => Number(el.style.opacity) > 0.9))
  const lifted = (await corners()).top
  assert(lifted > 0 && lifted < 20)
  await touch('touchEnd')
  await page.clock.runFor(64)
  assert((await corners()).top < lifted, 'Settle back into the grid on release')
  await page.clock.runFor(500)
  // Pull the E of an already placed REAR down through DART, brush the
  // drawer, and release back over DART before the row has opened again.
  await touch('touchStart', placed)
  await pull(0.65)
  await page.clock.runFor(240)
  const partial = (await band.boundingBox())!
  assert(partial.width > pitch * 2 && partial.width < pitch * 3.5, 'Peel away before leaving the board')
  assert((await center(band)).y > placed.y + 0.25 * pitch)
  await pull(2.1)
  await page.clock.runFor(240)
  assert(await page.locator('.cg-rack[data-return]').count())
  await pull(0.94)
  await page.clock.runFor(32)
  await touch('touchEnd')
  const printed = cell(11).locator('.cg-letter')
  let strength = 0
  for (let n = 0; n < 24; n++) {
    const match = await ribbon.evaluateAll(els =>
      els.length ? Number((els[0] as HTMLElement).style.getPropertyValue('--match')) : 1,
    )
    assert(match >= strength, 'A returning crossing should brighten only once')
    if (n === 0) assert.equal(match, 0, 'No circles on the free strip')
    if (match < 1) assert(await printed.isHidden(), 'The board must not light the crossing ahead of the strip')
    strength = match
    await page.clock.runFor(16)
  }
  assert.equal(strength, 1)
  assert(await printed.isVisible())
  assert.equal(await row(2), 'REAR')
  assert.equal(await row(3), 'DART')
  const gold = page.locator('.cg-gild')
  await touch('touchStart', await center(page.locator('[data-strip="0"]')))
  await touch('touchMove', await center(cell(1)))
  await page.clock.runFor(300)
  const outer = await corners()
  assert(outer.top > 49 && outer.bottom < 25, 'Follow the tablet rim on the outer row')
  await touch('touchEnd')
  await page.clock.runFor(48)
  assert.equal(await ribbon.count(), 1)
  assert.equal(await gold.count(), 0, 'Let the last strip land before turning the square gold')
  await page.clock.runFor(600)
  assert.equal(await ribbon.count(), 0)
  assert.equal(await gold.count(), 1)
  assert.equal(await row(0), 'CARD')
  // The first grab must work on an untouched drawer and on a restored
  // board, including the visible strip between adjacent letters.
  await page.goto(root + '?curiosities=18')
  const gridStrip = page.getByRole('button', { name: 'GRID', exact: true })
  await gridStrip.waitFor()
  await touch('touchStart', await center(gridStrip))
  await dragTouch(await center(cell(13)))
  await touch('touchEnd')
  await page.clock.runFor(500)
  assert.equal(await row(3), 'GRID')
  await finishDrawer()
  for (const [word, advice] of [
    ['RISE', 'Move GRID to make room for RISE.'],
    ['REED', 'Tap REED to make DEER.'],
  ]) {
    await touch('touchStart', await center(page.getByRole('button', { name: word, exact: true })))
    await dragTouch(await center(cell(5)))
    await touch('touchEnd')
    await page.clock.runFor(500)
    assert.equal(await page.locator('[role=status] span[aria-hidden=false]').textContent(), advice)
  }
  await page.reload()
  await cell(13).waitFor()
  const seam = (await cell(13).boundingBox())!
  await touch('touchStart', { x: seam.x + 4, y: seam.y + 4 })
  await dragTouch({ x: seam.x + 4, y: seam.y + 4 - 3 * seam.height })
  await touch('touchEnd')
  await page.clock.runFor(500)
  assert.equal(await row(0), 'GRID', 'The first grab near a letter corner should move the whole word')
  // A different touch height at the destination must not send GRID
  // to the second row or detach it while still over the first.
  for (const [from, start, end, column] of [
    [12, 0.12, 0.78, 0],
    [12, 0.1, 0.92, 2],
    [12, 0.95, 0.05, 0],
    [11, 0.5, 0.5, 3],
    [7, 0.5, 0.5, 2],
  ]) {
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await page.clock.runFor(500)
    assert.equal(await row(3), 'GRID')
    const src = (await cell(from).boundingBox())!
    const dst = (await cell(column).boundingBox())!
    const first = { x: src.x + src.width / 2, y: src.y + start * src.height }
    const last = { x: dst.x + dst.width / 2, y: dst.y + end * dst.height }
    await touch('touchStart', first)
    // A slow pass through the row centre used to start folding the
    // strip as the finger approached the edge from inside.
    const steps = end < 0.5 ? 42 : 7
    for (let step = 1; step <= steps; step++) {
      const t = step / steps
      await dragTouch({ x: first.x + (last.x - first.x) * t, y: first.y + (last.y - first.y) * t })
      await page.clock.runFor(32)
    }
    await page.clock.runFor(240)
    assert((await center(band)).y < dst.y + dst.height, 'GRID should preview in the top row')
    assert((await band.boundingBox())!.width > dst.width * 3.9, 'Stay attached inside the top edge')
    await touch('touchEnd')
    await page.clock.runFor(500)
    assert.equal(await row(0), 'GRID', 'Keep the previewed row after release')
  }
  // Drag the reflected I out of the square, then back along the same
  // horizontal line. The original grip must survive the round trip.
  const gate = (await page.locator('.cg-matrix').boundingBox())!
  const at = (x: number, y: number) => ({ x: gate.x + (x * gate.width) / 4, y: gate.y + (y * gate.height) / 4 })
  async function slide(...points: { x: number; y: number }[]) {
    await touch('touchStart', points[0])
    for (const point of points.slice(1)) {
      await dragTouch(point)
      await page.clock.runFor(160)
    }
    await touch('touchEnd')
    await page.clock.runFor(500)
  }
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion })
    await slide(at(0.5, 2.5), at(-0.15, 2.5), at(0.5, 2.5))
    assert.equal(await row(0), 'GRID', 'Restore the grabbed column after re-entry')
    await slide(at(0.5, 0.5), at(1.5, 0.5))
    assert.equal(await row(1), 'GRID', 'The diagonal crossing can slide sideways')
    await slide(at(0.5, 1.85), at(0.5, 1.16))
    assert.equal(await row(1), 'GRID', 'A drag within one row should stay there')
    await slide(at(0.5, 1.92), at(0.5, 2.34))
    assert.equal(await row(2), 'GRID', 'A short downward drag across a seam should move one row')
    await slide(at(0.5, 2.08), at(0.5, 1.66))
    assert.equal(await row(1), 'GRID', 'A short upward drag across a seam should move one row')
    await page.getByRole('button', { name: 'Hint', exact: true }).click()
    await slide(at(0.5, 1.5), at(0.5, 2.5))
    assert.equal(await row(2), 'GRID', 'A drag with a hint open should follow the hand')
    await slide(at(0.5, 2.5), at(0.5, 0.5))
    assert.equal(await row(0), 'GRID')
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // Moving back to the drawer is not a new board target. Keep the L
  // visible on every frame, including the instant of release.
  await page.goto(root + '?curiosities=31')
  const cloud = page.locator('[data-strip="1"]')
  await cloud.waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.clock.runFor(500)
  const guide = page.locator('.cg-bend-path .cg-trace')
  assert.match((await guide.getAttribute('d'))!, /C/, 'The gold guide should have a curved corner')
  const marker = await center(page.locator('.cg-bend-path circle').nth(2))
  const fromCloud = await center(cloud)
  await touch('touchStart', fromCloud)
  await dragTouch(await center(cell(2)))
  await page.clock.runFor(400)
  const atTurn = await center(glyph)
  assert(Math.hypot(marker.x - atTurn.x, marker.y - atTurn.y) < 1, 'The O should follow the curve')
  await dragTouch(await center(cell(10)))
  await page.clock.runFor(200)
  await dragTouch(fromCloud)
  await page.clock.runFor(150)
  assert(await guide.isVisible())
  await touch('touchEnd')
  for (let i = 0; i < 24; i++) {
    assert(await guide.isVisible(), 'Returning CLOUD must not hide the gold bend')
    await page.clock.runFor(16)
  }
  assert.equal(await ribbon.count(), 0)
  assert.equal(await page.locator('.printed').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Verified lift, reversal, drop and mid-return catch, CARD between rows and outside the grid, reflected grabs, first pickups on The gate, blocked moves and dismissing CLOUD.',
  )
} finally {
  await browser.close()
}
