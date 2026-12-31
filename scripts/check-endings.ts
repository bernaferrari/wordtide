import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { story } from '../src/game/levels.ts'
import { readSave } from './browser.ts'

const url = process.env.WORDTIDE_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome' })
const subjects = ['signal-crossing', 'homeward-train', 'attic-motes', 'red-kite', 'falling-thread', 'beacon-sweep']
const sizes = [
  [390, 844],
  [320, 568],
  [1366, 840],
  [667, 375],
]
const key = 'wordtide.progress.1'
try {
  const page = await browser.newPage({ offline: url.startsWith('file:'), viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(10000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url + '?classic')
  await page.locator('.board').waitFor()
  await page.waitForFunction(key => !!localStorage.getItem(key), key)
  const starting = await page.evaluate(readSave, key)
  // Reopen each completed board from a normal save. A player can return to
  // the sentence without replaying the puzzle or waiting for a celebration.
  for (const [chapter, subject] of subjects.entries()) {
    const current = chapter * 8 + 7
    const level = story[current]
    const save = {
      ...starting,
      current,
      solved: story.slice(0, current + 1).map((_, i) => i),
      games: { [current]: { board: level.solution, history: [] } },
    }
    await page.evaluate(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key, save })
    await page.reload()
    const art = page.locator(`.inlet[data-finale="${chapter + 1}"] .chapter-ending`)
    await art.waitFor()
    const action = art.locator('.' + subject)
    assert(await action.evaluate(el => el.getAnimations().length > 0), subject + ' did not animate')
    assert.equal(await page.locator('.paper-drift').count(), chapter === 5 ? 2 : 0)
    await page.locator('.board-shell.solved .board').click({ position: { x: 4, y: 4 } })
    await page.locator('.dialog.win').waitFor()
    assert.equal(await page.locator('.poem').getAttribute('aria-label'), level.line)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => !document.querySelector('.dialog.win')?.getAnimations({ subtree: true }).length)
    assert.equal(await art.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const horizon = await page.locator('.inlet').boundingBox()
      const primary = await page.locator('.win .primary').boundingBox()
      assert(horizon && primary)
      assert(primary.y + primary.height < horizon.y, subject + ' overlaps the action at ' + width)
      assert(
        await page
          .locator('.dialog.win')
          .evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
        subject + ' overflows at ' + width,
      )
      if (process.argv.includes('--preview'))
        await page.screenshot({ path: `test-results/ending-${chapter + 1}-${width}.png` })
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 390, height: 844 })
  }
  await page.evaluate(() => localStorage.setItem('wordtide.settings.1', JSON.stringify({ still: true })))
  await page.reload()
  const still = page.locator('.art.still .chapter-ending')
  await still.waitFor()
  assert.equal(await still.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  // The penultimate line names the two letters. Each is the exact message
  // read earlier, even when the player opens a save with motion turned off.
  const notes = page.locator('.last-letters')
  const openLine = async (current: number, still: boolean) => {
    const save = {
      ...starting,
      current,
      solved: story.slice(0, current + 1).map((_, i) => i),
      games: { [current]: { board: story[current].solution, history: [] } },
    }
    await page.evaluate(
      ({ key, save, still }) => {
        localStorage.setItem(key, JSON.stringify(save))
        localStorage.setItem('wordtide.settings.1', JSON.stringify({ still }))
      },
      { key, save, still },
    )
    await page.reload()
    await page.locator('.board-shell.solved .board').click({ position: { x: 4, y: 4 } })
    await page.locator('.dialog.win').waitFor()
  }
  await openLine(46, true)
  assert.equal(await notes.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [current, message] of [
    [4, 'kite'],
    [9, 'spool'],
  ] as const) {
    await openLine(current, true)
    const glimpse = page.locator(`.inlet [data-letter="${message}"]`)
    assert.equal(await glimpse.count(), 1)
    assert.equal(await glimpse.locator('text').count(), 0)
    assert.equal(await notes.count(), 0)
    if (process.argv.includes('--preview')) await page.screenshot({ path: `test-results/ending-${message}.png` })
  }
  await openLine(46, false)
  const originals = [story[4], story[9]].map(l => l.line.match(/“(.+?)”/)![1])
  for (const [i, line] of originals.entries()) {
    assert.equal(line.split(' ').length, 7)
    const svg = notes.getByRole('img', { name: line, exact: true })
    assert.equal(await svg.count(), 1)
    assert.equal((await svg.locator('text').textContent())?.replaceAll(' ', ''), line.replaceAll(' ', ''))
    assert.equal(await svg.evaluate(el => el.parentElement!.matches('.paper-half')), true, 'Missing half ' + i)
  }
  for (const [width, height] of [...sizes, [568, 320], [440, 450]]) {
    await page.setViewportSize({ width, height })
    const paper = await notes.boundingBox()
    const primary = await page.locator('.win .primary').boundingBox()
    assert(paper && primary && paper.y + paper.height < primary.y)
    assert(
      await page
        .locator('.dialog.win')
        .evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
      'Notes overflow at ' + width,
    )
    if (process.argv.includes('--preview')) await page.screenshot({ path: `test-results/ending-letters-${width}.png` })
  }
  await page.locator('.win .primary').click()
  await page.getByRole('heading', { name: story[47].title, exact: true }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // A carried word keeps its letters and its color through the turn.
  for (const [id, expected] of [
    [4, ['KITE']],
    [11, ['TRAIN']],
    [12, ['MINE']],
    [19, ['MAP']],
    [26, ['COMES', 'SAY', 'SORRY']],
    [34, ['ONE', 'SEE']],
  ] as const) {
    await openLine(id, false)
    const marks = await page.locator('.win').evaluate(dialog => {
      dialog.querySelector<HTMLButtonElement>('.primary')!.click()
      return Array.from(dialog.querySelectorAll('[data-carry]'), word => ({
        word: Array.from(word.querySelectorAll('em'), em => em.textContent)
          .join('')
          .toUpperCase(),
        ink: getComputedStyle(word).getPropertyValue('--start'),
      }))
    })
    assert.deepEqual(marks.map(m => m.word).sort(), expected, story[id].title)
    await page.getByRole('heading', { name: story[id + 1].title, exact: true }).waitFor()
    for (const mark of marks) {
      const ink = await page
        .locator('[data-word="' + mark.word + '"]')
        .evaluate(el => getComputedStyle(el).getPropertyValue('--start'))
      assert.equal(ink, mark.ink, mark.word)
    }
  }
  await openLine(46, false)
  // Verify the actual fold and the two launch points even on a fast tap.
  const boats = await page.locator('.win').evaluate(dialog => {
    dialog.querySelector<HTMLButtonElement>('.primary')!.click()
    const letters = dialog.querySelector<HTMLElement>('.last-letters')!
    return {
      origins: letters.dataset.origins,
      folds: letters
        .getAnimations({ subtree: true })
        .filter(a => a instanceof CSSAnimation && a.animationName === 'fold-peak').length,
    }
  })
  assert.equal(boats.folds, 2)
  assert.equal(boats.origins?.length, story[47].words.length)
  assert.equal(new Set(boats.origins).size, 2)
  await page.getByRole('heading', { name: story[47].title, exact: true }).waitFor()
  assert.equal(await notes.count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'All six chapter endings passed, including the two letters, their launch, short screens and motion settings.',
  )
} finally {
  await browser.close()
}
