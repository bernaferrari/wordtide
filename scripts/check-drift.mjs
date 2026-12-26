import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const address = server.httpServer.address()
const base = 'http://127.0.0.1:' + address.port
const browser = await chromium.launch({ channel: 'chrome' })

function same(a, b) {
  return a.join(',') === b.join(',')
}
function verify(trial, expected) {
  const queue = [trial.initial]
  const seen = new Set()
  let longest = 0
  for (const state of queue) {
    const id = state.join(',')
    if (seen.has(id)) continue
    seen.add(id)
    let current = state
    const steps = new Set()
    while (!trial.solved(current)) {
      assert(!steps.has(current.join(',')), 'Hint cycle in ' + trial.title)
      steps.add(current.join(','))
      const next = trial.hint(current).next
      assert(
        trial.moves(current).some(m => same(m, next)),
        'Hint must be a legal move',
      )
      current = next
    }
    if (same(state, trial.initial)) assert.equal(steps.size, expected, trial.title)
    longest = Math.max(longest, steps.size)
    if (!trial.solved(state)) for (const next of trial.moves(state)) queue.push(next)
  }
  return [seen.size, longest]
}
async function center(locator) {
  const r = await locator.boundingBox()
  assert(r)
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}
try {
  const { drift } = await server.ssrLoadModule('/src/trials/Drift.tsx')
  console.log(
    'Drift graphs',
    drift.map((t, i) => verify(t, i + 1)),
  )
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const cdp = phone ? await page.context().newCDPSession(page) : null
    const click = l => (phone ? l.tap() : l.click())
    const btn = name => page.getByRole('button', { name, exact: true })
    for (const [i, trial] of drift.entries()) {
      await page.goto(base + '/#drift/' + (i + 1))
      await page.locator('.drift-board').waitFor()
      if (i === 3)
        await page.screenshot({ path: 'test-results/drift-' + (phone ? 'phone' : 'desktop') + '.jpg', quality: 90 })
      let state = trial.initial
      let n = 0
      while (!trial.solved(state)) {
        assert(n++ < 8)
        const hint = trial.hint(state)
        const [, letter, from, side, to] = /^Move (.) from (\w+) to the (left|right) of (\w+)\.$/.exec(hint.text) ?? []
        assert(letter, hint.text)
        const source = page.getByRole('button', { name: new RegExp('^Move ' + letter + ' from ' + from + ',') }).first()
        const dest = btn('Add ' + letter + ' to ' + to + ' on the ' + side)
        if (n === 1 && i > 0) {
          // Drag to a live destination with real pointer or touch events.
          const a = await center(source)
          if (phone) {
            const touch = (type, point) =>
              cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
            await touch('touchStart', a)
            await touch('touchMove', { x: a.x + 10, y: a.y })
            const b = await center(dest)
            for (let step = 1; step <= 8; step++)
              await touch('touchMove', { x: a.x + ((b.x - a.x) * step) / 8, y: a.y + ((b.y - a.y) * step) / 8 })
            await touch('touchEnd')
          } else {
            await page.mouse.move(a.x, a.y)
            await page.mouse.down()
            await page.mouse.move(a.x + 10, a.y)
            const b = await center(dest)
            await page.mouse.move(b.x, b.y, { steps: 8 })
            await page.mouse.up()
          }
          // Undo the first move, then repeat via the tap path.
          await click(btn('Undo'))
        }
        await click(source)
        if (i === 3 && n === 1)
          await page.screenshot({
            path: 'test-results/drift-selected-' + (phone ? 'phone' : 'desktop') + '.jpg',
            quality: 90,
          })
        await click(dest)
        state = hint.next
      }
      await page.getByRole('dialog').waitFor()
      assert.equal(await page.locator('.current-verse').textContent(), trial.line)
      await click(btn('Replay'))
      await page.locator('.drift-board').waitFor()
      await click(btn('Hint'))
      await click(btn('Place'))
      if (!trial.solved(trial.hint(trial.initial).next)) {
        await click(btn('Reset'))
        await click(btn('Undo'))
      }
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log((phone ? 'Touch' : 'Desktop') + ' Drift playthrough passed.')
  }
} finally {
  await browser.close()
  await server.close()
}
