import type { SavedProgress } from '../src/game/progress.ts'
import assert from 'node:assert/strict'
import type { CDPSession, Locator, Page } from 'playwright'
import type { Pos } from '../src/game/types.ts'

// Passed directly to page.evaluate, so this function runs in the browser.
export function readSave(key: string): SavedProgress {
  const stored = localStorage.getItem(key)
  if (!stored) throw Error('No game saved at ' + key)
  return JSON.parse(stored)
}

export function buttons(page: Page) {
  return (name: string | RegExp) => page.getByRole('button', { name, exact: true })
}

export async function center(locator: Locator) {
  const box = await locator.boundingBox()
  assert(box, 'Missing board or tile: ' + locator)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

// Native pointer capture needs a continuous gesture. Playwright's touchscreen
// only taps, so these tests dispatch one contact through Chromium.
export function touchEvents(session: CDPSession | false | null) {
  return (...event: [type: 'touchStart' | 'touchMove', point: Pos] | [type: 'touchEnd' | 'touchCancel']) => {
    assert(session, 'Touch events need a mobile session')
    const [type, point] = event
    return session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
  }
}
