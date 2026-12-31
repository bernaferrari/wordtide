export const stamp = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
export function deal(date: string, glass: boolean) {
  const time = Date.parse(date + 'T00:00Z') / 86400000
  if (glass) return mod(time * 5, 18)
  // Move Sunday's theme forward each week. In five weeks every study
  // appears once, with a different mechanism on each consecutive day.
  const weekday = new Date(time * 86400000).getUTCDay()
  const week = Math.floor((time - 3) / 7)
  const kind = mod(week + weekday * 2, 7)
  return kind * 5 + mod(week, 5)
}
function mod(n: number, size: number) {
  return ((n % size) + size) % size
}
