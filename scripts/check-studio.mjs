import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: true,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(7500)
  const btn = name => page.getByRole('button', { name, exact: true })
  const tap = name => btn(name).tap()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('letterdrift.variations.1')))
  const words = () => page.locator('.design .word').evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-label')))
  const solve = async line => {
    for (let i = 0; i < 8; i++) {
      if (await page.locator('.solved').count()) break
      await tap('Hint')
      await tap('Place')
    }
    await page.locator('.win').waitFor()
    assert.equal(await page.locator('.poem').getAttribute('aria-label'), line)
  }
  await page.goto(new URL('../Wordtide.html?variations', import.meta.url).href)
  await tap('Mute sound')
  await tap('Hint')
  await tap('Place')
  const story = await saved()
  await tap('Levels')
  await tap('Create')
  const message = page.getByLabel('Hidden message')
  await message.waitFor()
  assert.equal(await message.inputValue(), '')
  assert.equal(await page.locator('.studio .design, .studio-actions, .studio [role=status]').count(), 0)
  await message.fill('Hello')
  await tap('Make puzzle')
  await page.getByText(/Use two different words/).waitFor()
  await message.fill('Night sky')
  await tap('Make puzzle')
  await page.getByText(/share a letter/).waitFor()
  await message.fill('Wish you were here.')
  await tap('Make puzzle')
  assert.equal(await message.inputValue(), 'Wish you were here.')
  assert(await btn('Play').isEnabled())
  await tap('My puzzles')
  await tap('New puzzle')
  assert.equal(await message.inputValue(), '')
  const screens = [
    [545, 965],
    [430, 800],
    [320, 568],
    [375, 667],
    [568, 320],
    [740, 360],
    [820, 1180],
    [1280, 800],
    [390, 844],
  ]
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height })
    const fits = await page
      .locator('.studio')
      .evaluate(d => d.scrollWidth <= d.clientWidth + 1 && d.scrollHeight <= d.clientHeight + 1)
    assert(fits, 'composer overflow ' + width + ' x ' + height)
  }
  await tap('Try an example')
  await page.getByLabel('Puzzle title').waitFor()
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height })
    const problems = await page.locator('.studio').evaluate(d => {
      const r = sel => d.querySelector(sel).getBoundingClientRect()
      const failures = []
      if (d.scrollWidth > d.clientWidth + 1 || r('.design-tools').right > innerWidth) failures.push('horizontal scroll')
      if (r('.studio-actions').bottom > innerHeight + 1) failures.push('actions offscreen')
      if (r('.studio-top h2').right >= r('.studio-top button').left) failures.push('title')
      if (r('.studio-top button').right >= r('.close').left) failures.push('close')
      const board = r('.design-board'),
        actions = r('.studio-actions')
      if (board.bottom > actions.top && board.left < actions.right && board.right > actions.left) failures.push('board')
      return failures
    })
    assert.deepEqual(problems, [], width + ' x ' + height + ': ' + problems.join(','))
  }
  assert.equal(await page.getByPlaceholder('Title').inputValue(), '')
  assert.equal(await btn('SEA').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.design [data-word="SEA"]').count(), 1)
  await page.getByLabel('Hidden message').fill('Wish you were here.')
  const sample = await words()
  // Break one arm away from the sample to verify manual editing and validation.
  const editor = page.locator('.design .board')
  const rect = await editor.boundingBox()
  const grip = await editor.locator('[data-word="HERE"] .tile').last().boundingBox()
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.93, rect.y + rect.height * 0.84, { steps: 7 })
  await page.mouse.up()
  assert.notDeepEqual(await words(), sample)
  assert(await btn('Play').isDisabled())
  await tap('Undo layout change')
  assert.deepEqual(await words(), sample)
  await tap('Arrange')
  assert.notDeepEqual(await words(), sample)
  await tap('Undo layout change')
  assert.deepEqual(await words(), sample)
  await tap('YOU')
  assert(await btn('Save').isDisabled())
  await tap('YOU')
  await page.getByLabel('Puzzle title').fill('Moonlight')
  const line = 'Wish you were here. 💜'
  await page.getByLabel('Hidden message').fill(line)
  const style = page.getByLabel('Puzzle style')
  for (const mode of ['Fog', 'Star Map', 'Open Water', 'Classic', 'Linked Words']) {
    await style.selectOption(mode)
    await tap('Play')
    await page.locator('.custom-title').waitFor()
    assert.equal(await page.locator('.custom-title').textContent(), 'Moonlight')
    await tap('Hint')
    await tap('Place')
    await tap('Undo')
    assert(await btn('Reset').isDisabled())
    await solve(line)
    await tap('Back to editor')
    await style.waitFor()
    assert.equal(await style.inputValue(), mode)
  }
  assert.deepEqual(await saved(), story)
  await tap('Save')
  await tap('My puzzles')
  const download = page.waitForEvent('download')
  await tap('Export Moonlight')
  const file = await download
  assert.equal(file.suggestedFilename(), 'Moonlight.wordtide')
  const data = await readFile(await file.path())
  assert.equal(JSON.parse(data).line, line)
  await page.reload()
  await tap('Levels')
  await tap('Create')
  await tap('My puzzles')
  await tap('Edit Moonlight')
  await page.getByLabel('Puzzle title').fill('Nightfall')
  await tap('Update')
  await tap('My puzzles')
  await tap('Delete Nightfall')
  await tap('Delete')
  await page.getByText('Save a puzzle in the editor to keep it here.').waitFor()
  const importPuzzle = buffer =>
    page.locator('[type=file]').setInputFiles({ name: 'test.letterdrift', mimeType: 'application/json', buffer })
  await importPuzzle(Buffer.from('{}'))
  await page.getByText('Choose a valid Wordtide puzzle file.').waitFor()
  await importPuzzle(data)
  await page.locator('.custom-title').waitFor()
  assert(!(await page.getByText(line).count()))
  await solve(line)
  await tap('Levels')
  await tap('Close')
  assert.deepEqual(await saved(), story)
  console.log('Edited, saved, reloaded, exported and played five styles while preserving story progress.')

  // On a linked puzzle, placing either arm must carry its partner. Check
  // physical touch input, save reload, a turn and a history round trip.
  await tap('Levels')
  await tap('Next chapter')
  const open = async id => {
    await page.locator('[data-level="' + (id - 1) + '"]').tap()
    await page.locator('.dialog').waitFor({ state: 'hidden' })
  }
  await open(10)
  const visible = () => page.locator('.contour').getAttribute('data-visible')
  assert.equal(await visible(), '2')
  await tap('Hint')
  await tap('Place')
  assert.equal(await visible(), '3')
  await tap('Undo')
  assert.equal(await visible(), '2')
  await tap('Levels')
  await open(13)
  const send = await page.context().newCDPSession(page)
  const dragTouch = async (from, to) => {
    const touch = (type, ...touchPoints) => send.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', from)
    await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
    await touch('touchMove', to)
    assert.equal(await page.locator('.word.moving').count(), 2)
    await touch('touchEnd')
  }
  const point = async el => {
    const r = await el.boundingBox()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  const tile = (name, n) => page.locator('[data-word="' + name + '"] .tile').nth(n)
  await tile('GROWN', 0).tap()
  let pair = (await saved()).games[12].board
  assert.equal(pair[0].vertical, false)
  assert.equal(pair[1].vertical, true)
  await tap('Undo')
  await dragTouch(await point(tile('BEARD', 1)), await point(tile('ONE', 2)))
  pair = (await saved()).games[12].board
  assert.deepEqual(pair.slice(0, 2), [
    { x: 5, y: 3, vertical: true },
    { x: 2, y: 4, vertical: false },
  ])
  await page.reload()
  await page.locator('.hinge').first().waitFor()
  assert.deepEqual((await saved()).games[12].board, pair)
  await tap('Reset')
  await tap('Undo')
  assert.deepEqual((await saved()).games[12].board, pair)
  await solve('He’s grown a beard. I have one too.')
  assert.deepEqual(errors, [])
  console.log('Fog reveals and touch gestures, rotation, reload, reset and undo for linked pieces passed.')
} finally {
  await browser.close()
}
