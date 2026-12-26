// Give each new gesture a second outing before switching. In the back
// half we revisit the three rules one at a time, with different deductions.
export const mix = [
  [0, 0],
  [0, 1], // move a single letter, then use the newly exposed end
  [1, 0],
  [1, 1], // fuse a pair, then reserve a partner for another word
  [2, 0],
  [2, 1], // pivot, then align a chain of crossings
  [0, 2],
  [1, 2],
  [2, 2], // borrow a space, find alternate endings, clear a path
  [1, 3],
  [0, 3],
  [2, 3],
] as const
