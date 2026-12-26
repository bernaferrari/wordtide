// Each puzzle settles on a different part of the two prism paintings.
// Offsets are fractions of the viewport, shared by WebGL and the fallback.
export type View = { x: number; y: number; zoom: number }

const views: View[] = [
  { x: 0, y: 0, zoom: 1 },
  { x: -.026, y: .085, zoom: 1.11 },
  { x: .078, y: -.032, zoom: 1.08 },
  { x: -.076, y: -.042, zoom: 1.13 },
  { x: .026, y: .074, zoom: 1.05 },
  { x: .08, y: .012, zoom: 1.14 },
  { x: -.043, y: -.077, zoom: 1.09 },
  { x: -.078, y: .045, zoom: 1.06 },
]

export const viewFor = (index: number) => views[index % views.length]
export const travelTime = 810

// Let the two beams pass close to the viewer while the words open,
// then ease into the new crossing without pulling the board along.
export function travel(from: View, to: View, progress: number): View {
  const t = 1 - (1 - progress) ** 2
  const mix = t * t * (3 - 2 * t)
  return {
    x: from.x + (to.x - from.x) * mix,
    y: from.y + (to.y - from.y) * mix,
    zoom: from.zoom + (to.zoom - from.zoom) * mix + .135 * Math.sin(Math.PI * t) ** 2,
  }
}
