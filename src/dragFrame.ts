// Keep the most recent input. A release can cancel the paint without
// losing the pending sample or leaving a callback for the next grab.
export function dragFrame<T>(paint: (value: T) => void) {
  let frame: number | undefined
  let latest: T
  return {
    request(value: T) {
      latest = value
      frame ??= requestAnimationFrame(() => {
        frame = undefined
        paint(latest)
      })
    },
    cancel() {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
    },
  }
}
