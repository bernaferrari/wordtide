import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buttons } from './browser.ts'

declare const window: Window & { commits: number; pointer: number }

const url = process.env.WORDTIDE_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    window.commits = 0
    Object.assign(window, {
      __REACT_DEVTOOLS_GLOBAL_HOOK__: {
        supportsFiber: true,
        inject: () => 1,
        onCommitFiberRoot: () => window.commits++,
        onCommitFiberUnmount() {},
        checkDCE() {},
      },
    })
    window.addEventListener(
      'pointerdown',
      e => {
        window.pointer = e.pointerId
      },
      true,
    )
  })
  await page.goto(url + '?classic')
  await buttons(page)('Mute sound').click()
  const board = page.locator('.board')
  const bounds = await board.boundingBox()
  assert(bounds)
  const cell = bounds.width / 9
  await page.mouse.move(bounds.x + cell * 2.5, bounds.y + cell / 2)
  await page.mouse.down()
  await page.locator('.slots rect').first().waitFor()
  const result = await board.evaluate(async grid => {
    const word = grid.querySelector<HTMLElement>('[data-word=TIDE]')!
    const tile = word.querySelectorAll('.tile')[2]
    const rect = grid.getBoundingClientRect()
    const cell = rect.width / 9
    const start = tile.getBoundingClientRect()
    const x = start.left + start.width / 2
    const y = start.top + start.height / 2
    const send = (type: string, dx: number, dy: number) =>
      window.dispatchEvent(
        new PointerEvent(type, {
          pointerId: window.pointer,
          pointerType: 'mouse',
          buttons: type === 'pointermove' ? 1 : 0,
          clientX: x + dx * cell,
          clientY: y + dy * cell,
        }),
      )
    const tick = () => new Promise(requestAnimationFrame)
    await tick()
    const initial = window.commits
    // Include both a slot snap and a swap preview with FOAM.
    for (let i = 0; i < 36; i++) {
      if (i < 8) send('pointermove', 5, 8)
      else send('pointermove', 2, i >= 10 && i < 20 ? 2 : 0)
      await tick()
      if (i === 7 && !grid.querySelector('[data-word=FOAM][data-exchange]')) throw Error('Missing swap preview')
    }
    await Promise.allSettled(
      word
        .getAnimations({ subtree: true })
        .filter(a => a.id === 'word-turn')
        .map(a => a.finished),
    )
    const commits = window.commits - initial

    // Step only the drag callbacks synchronously. This tests input sampling
    // at 120 Hz on any display, not the hardware's compositor or GPU.
    const raf = window.requestAnimationFrame
    const cancel = window.cancelAnimationFrame
    let id = 0
    const queue = new Map<number, FrameRequestCallback>()
    window.requestAnimationFrame = cb => {
      queue.set(++id, cb)
      return id
    }
    window.cancelAnimationFrame = token => {
      queue.delete(token)
    }
    const observer = new MutationObserver(() => {})
    observer.observe(word, { attributes: true, attributeFilter: ['style'] })
    const times: number[] = []
    let writes = 0
    let error = 0
    const read = Element.prototype.getBoundingClientRect
    let reads = 0
    Element.prototype.getBoundingClientRect = function () {
      reads++
      return read.call(this)
    }
    try {
      for (let i = 0; i < 120; i++) {
        const before = performance.now()
        let dx = 0
        for (let j = 0; j < 4; j++) {
          dx = 2.5 + 1.9 * Math.sin((i + j / 4) * 0.083)
          send('pointermove', dx, 0.12)
        }
        if (queue.size !== 1 || observer.takeRecords().length) throw Error('Moves must share a single deferred paint')
        const callbacks = Array.from(queue.values())
        queue.clear()
        for (const callback of callbacks) callback((i * 1000) / 120)
        times.push(performance.now() - before)
        writes += observer.takeRecords().length
        const painted = read.call(tile)
        error = Math.max(
          error,
          Math.hypot(painted.left - start.left - dx * cell, painted.top - start.top - 0.12 * cell),
        )
      }
      Element.prototype.getBoundingClientRect = read
      // Lift with stale coordinates before the last scheduled frame.
      send('pointermove', 2, 2)
      send('pointerup', 0, 0)
      return { initial, commits, writes, reads, error, pending: queue.size, p95: times.sort((a, b) => a - b)[113] }
    } finally {
      Element.prototype.getBoundingClientRect = read
      observer.disconnect()
      window.requestAnimationFrame = raf
      window.cancelAnimationFrame = cancel
    }
  })
  console.log(result)
  assert(result.initial > 0, 'React commit counter must be active')
  assert.equal(result.commits, 0, 'Movement and snapping must stay outside React')
  assert.equal(result.writes, 120, 'One transform per frame')
  assert.equal(result.reads, 0, 'Free movement must not measure layout')
  assert(result.error < 1, 'The grabbed letter must track the newest input within a pixel')
  assert.equal(result.pending, 0, 'No queued paint after release')
  await page.mouse.up()
  await page.locator('[data-word=TIDE][aria-label*="across from row 3, column 3"]').waitFor()
  assert.equal(
    await page.locator('.moving, [data-exchange], .outline, .joinable, .joining, .length-match, .slots rect').count(),
    0,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
