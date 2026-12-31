// A stop has one silhouette and six different fills. Keeping the geometry,
// competing lengths, opening obstruction and rule fixed lets the player
// change subjects without moving to a different point on the learning curve.
export type Rule = 'classic' | 'exchange' | 'islands' | 'fog' | 'linked' | 'stars' | 'tangle'
export const cardSize = 8
export const cardsPerSea = 10
export const seas = 6
export const distance = cardSize * cardsPerSea * seas
export type Stop = {
  rule: Rule
  start: number[]
  solution: number[]
  fixed: number[]
  pair?: [number, number]
  fills: string[]
}

export function decode(n: number) {
  return { x: n % 9, y: Math.floor((n % 99) / 9), vertical: n >= 99 }
}
