// Move the background of each word and its individual letters separately.
// A vertical strip can turn into place without tilting or stretching its type.
export function revealLine(dialog: HTMLDialogElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (reduced.matches) return
  const finished = dialog.querySelectorAll<HTMLElement>('[data-reveal]')
  const sources = document.querySelectorAll<HTMLElement>('.board .word')
  const animations: Animation[] = []
  const timing = { duration: 660, easing: 'cubic-bezier(.33,.03,.13,1)', fill: 'backwards' } as const
  const center = (a: DOMRect, b: DOMRect) =>
    'translate(' + (a.x - b.x + (a.width - b.width) / 2) + 'px,' + (a.y - b.y + (a.height - b.height) / 2) + 'px)'

  for (const word of finished) {
    const source = sources[Number(word.dataset.reveal)]
    if (!source) continue
    const vertical = source.classList.contains('vertical')
    const rect = source.getBoundingClientRect()
    const cell = vertical ? rect.width : rect.height
    const width = (vertical ? rect.height : rect.width) - 0.19 * cell
    const band = word.querySelector('i')!
    const target = band.getBoundingClientRect()
    const angle = vertical ? '90deg' : '0deg'
    const scale = 'scale(' + width / target.width + ', ' + (0.81 * cell) / target.height + ')'
    const from = center(rect, target) + ' rotate(' + angle + ') ' + scale
    animations.push(
      band.animate([{ transform: from }, { transform: 'translate(0, 0) rotate(0deg) scale(1, 1)' }], timing),
    )
    const letters = source.querySelectorAll('.face')
    word.querySelectorAll('em').forEach((letter, i) => {
      const destination = letter.getBoundingClientRect()
      const origin = letters[i].getBoundingClientRect()
      const translate = center(origin, destination)
      const ratio = parseFloat(getComputedStyle(letters[i]).fontSize) / parseFloat(getComputedStyle(letter).fontSize)
      animations.push(
        letter.animate(
          [
            { transform: translate + ' scale(' + ratio + ')', opacity: 0.72 },
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
          ],
          timing,
        ),
      )
    })
  }
  // Flight paths are measured in screen coordinates. If the user turns
  // the phone mid-flight, settle on the newly wrapped sentence immediately.
  function settle() {
    animations.forEach(animation => animation.cancel())
    window.removeEventListener('resize', settle)
    reduced.removeEventListener('change', settle)
  }
  window.addEventListener('resize', settle)
  reduced.addEventListener('change', settle)
  return settle
}
