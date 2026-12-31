import { levels, otherReadings, story } from './levels.ts'
import type { Progress } from './progress.ts'

// The two memories are both true. A detail in the margin recalls which
// version the player saw first, even after a replay or a journal flip.
const notes = [
  {
    scene: 'Missing',
    lines: [
      'I’d forgotten how he laughs. Twice, with a little whistle in between.',
      '“Higher,” he says. I hadn’t told him what I was thinking.',
    ],
  },
  {
    scene: 'Shortcut',
    lines: [
      'I still give directions by the tree that used to be there.',
      'He names the street after our dog. I use it on all my letters.',
    ],
  },
  {
    scene: 'The Wreck',
    lines: [
      'Teeth marks on both sticks. I used to hold them in my mouth to tie the string.',
      'I turn the wing over. He’s written his name under mine.',
    ],
  },
  {
    scene: 'The Run',
    lines: ['I look back. Our footprints stop before we do.', 'Two sets of bare footprints across the Milky Way.'],
  },
  {
    scene: 'A Kitchen',
    lines: [
      'Our old kitchen clock. The second hand ticks each time I blink.',
      'I know which of us is writing. My brother still sticks his tongue out.',
    ],
  },
  {
    scene: 'Upstairs',
    lines: [
      'We leave the kitchen window open now, even in winter.',
      'On Sunday I knock twice on his front door. He knocks twice back.',
    ],
  },
]

export function postscript(progress: Pick<Progress, 'solved' | 'readings'>, chapter: number) {
  if (levels !== story) return
  const note = notes[chapter]
  if (!note) return
  const first = chapter * 8
  const pages = story.slice(first, first + 8)
  if (!pages.every((_, i) => progress.solved.includes(first + i))) return
  const missing = pages.findIndex((_, i) => otherReadings[first + i] && progress.readings?.[first + i]?.length !== 2)
  if (missing >= 0) return { missing: first + missing }
  const scene = story.findIndex(level => level.title === note.scene)
  return { line: note.lines[progress.readings?.[scene]?.[0] ?? 0] }
}
