// Sample an underdamped unit step once. The browser interpolates the curve
// on the compositor. Pointer tracking stays direct until a piece catches.
const damping = 0.68
const frequency = Math.sqrt(1 - damping * damping)
const samples = Array.from({ length: 33 }, (_, i) => {
  if (i === 32) return '1'
  const t = (9.5 * i) / 32
  const offset = Math.cos(frequency * t) + (damping / frequency) * Math.sin(frequency * t)
  return (1 - Math.exp(-damping * t) * offset).toFixed(4)
})
const curve = 'linear(' + samples.join(',') + ')'
export const spring =
  typeof CSS !== 'undefined' && CSS.supports('animation-timing-function', curve)
    ? curve
    : 'cubic-bezier(.18,.95,.25,1.09)'
