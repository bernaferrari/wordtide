// Delay Web Audio setup until a gesture so an untouched board stays silent.
type Cue = 'pick' | 'drop' | 'rotate' | 'match' | 'win' | 'undo' | 'tap' | 'error' | 'hint' | 'next' | 'reset' | 'page'

type Mixer = { context: AudioContext; output: GainNode; music: GainNode; effects: GainNode }
let mixer: Mixer | undefined
let musicGain = 0.45
let effectsGain = 1
let enabled = true
let interacted = false
let suspendTimer: number | undefined
const voices = new Set<OscillatorNode>()

// These pages use the same mixer and gesture policy, with a sustained
// tonic and fifth under the notes played by the player's hands.
const live =
  typeof location !== 'undefined' &&
  ['curiosities', 'glass', 'garden'].some(k => new URLSearchParams(location.search).has(k))
let step = 0
function pad({ context, music }: Mixer) {
  for (const hz of [130.81, 196, 261.63, 392.4]) {
    const voice = context.createOscillator(),
      gain = context.createGain()
    const breath = context.createOscillator(),
      depth = context.createGain()
    voice.frequency.value = hz
    gain.gain.value = 0
    gain.gain.linearRampToValueAtTime(0.018, context.currentTime + 2)
    breath.frequency.value = hz / 3400
    depth.gain.value = 0.006
    breath.connect(depth).connect(gain.gain)
    voice.connect(gain).connect(music)
    breath.start()
    voice.start()
  }
}
function chime(bus: Mixer, done: boolean) {
  const scale = [261.63, 293.66, 329.63, 392, 440, 523.25]
  const pitch = scale[step++ % scale.length]
  bubble(bus, pitch, pitch, 1.32, 0.058)
  bubble(bus, pitch * 2, pitch * 2, 0.72, 0.015)
  if (done) {
    step = 0
    for (const [i, n] of [0, 3, 5].entries()) bubble(bus, scale[n], scale[n], 2, 0.04, 0.11 + i * 0.115)
  }
}

const tracks = ['./audio/saltglass.mp3', './audio/kite.mp3', './audio/ember.mp3']
const lastTrack = 'letterdrift.last-track'
let previous = -1
let remaining: number[] = []
let preparing = false
let nextStart = 0
let musicTimer: number | undefined

function pickTrack() {
  if (!remaining.length) {
    remaining = tracks.map((_, i) => i)
    try {
      if (previous < 0) previous = Number(localStorage.getItem(lastTrack) ?? -1)
    } catch {
      /* Private windows can still shuffle in memory. */
    }
  }
  const choices = remaining.length > 1 ? remaining.filter(i => i !== previous) : remaining
  const index = choices[Math.floor(Math.random() * choices.length)]
  remaining = remaining.filter(i => i !== index)
  return index
}

// Schedule against the audio clock, which pauses in the background. Only
// decode the next piece as the current one approaches its closing phrase.
function scheduleMusic() {
  window.clearTimeout(musicTimer)
  if (live || !mixer || preparing || !enabled || !musicGain || document.hidden) return
  const wait = nextStart - mixer.context.currentTime - 12
  if (wait > 0.05) {
    musicTimer = window.setTimeout(scheduleMusic, wait * 1000)
    return
  }
  void queueMusic(mixer)
}

async function queueMusic({ context, music }: Mixer) {
  preparing = true
  let queued = false
  try {
    const attempted = new Set<number>()
    while (attempted.size < tracks.length) {
      const index = pickTrack()
      if (attempted.has(index)) continue
      attempted.add(index)
      try {
        const response = await fetch(tracks[index])
        if (!response.ok) continue
        const source = context.createBufferSource()
        source.buffer = await context.decodeAudioData(await response.arrayBuffer())
        const start = Math.max(nextStart, context.currentTime)
        const end = start + source.buffer.duration
        const volume = context.createGain()
        volume.gain.setValueAtTime(0, start)
        volume.gain.linearRampToValueAtTime(1, start + (nextStart ? 2.4 : 0.8))
        volume.gain.setValueAtTime(1, end - 5)
        volume.gain.linearRampToValueAtTime(0, end)
        source.connect(volume).connect(music)
        source.start(start)
        nextStart = end - 4.5
        previous = index
        queued = true
        try {
          localStorage.setItem(lastTrack, String(index))
        } catch {
          /* Storage is optional. */
        }
        break
      } catch {
        /* Skip a missing track without silencing interaction sounds. */
      }
    }
  } finally {
    preparing = false
    if (queued) scheduleMusic()
  }
}

function syncPlayback() {
  if (!mixer) return
  const { context, output } = mixer
  const audible = enabled && !document.hidden && (musicGain > 0 || effectsGain > 0)
  scheduleMusic()
  window.clearTimeout(suspendTimer)
  output.gain.setTargetAtTime(audible ? 1.55 : 0, context.currentTime, 0.012)
  if (audible) {
    void context.resume().catch(() => {}) // Try again on the next gesture.
  } else {
    // Discard delayed celebration bubbles before suspending the audio clock.
    for (const voice of voices) voice.stop(context.currentTime + 0.06)
    suspendTimer = window.setTimeout(() => {
      void context.suspend()
    }, 80)
  }
}

export function initAudio(): void {
  interacted = true
  if (!enabled || document.hidden || !window.AudioContext || (!musicGain && !effectsGain)) return
  if (mixer) {
    if (mixer.context.state !== 'running') syncPlayback()
    return
  }
  try {
    const context = new AudioContext()
    const output = context.createGain()
    output.connect(context.destination)
    const bus = (gain: number) => {
      const node = context.createGain()
      node.gain.value = gain
      node.connect(output)
      return node
    }
    mixer = { context, output, music: bus(musicGain), effects: bus(effectsGain) }
    if (live) pad(mixer)
  } catch {
    return // Audio may be unavailable in a restricted browser.
  }
  document.addEventListener('visibilitychange', syncPlayback)
  syncPlayback()
}

export function setAudio(on: boolean): void {
  enabled = on
  if (mixer) syncPlayback()
  else if (on && interacted) initAudio()
}

// Retarget a live slider from its current gain. A finite ramp reaches
// absolute silence at zero, even while the other bus is playing.
function ramp(node: GainNode, level: number) {
  const now = node.context.currentTime
  const gain = node.gain
  const current = gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(current, now)
  gain.linearRampToValueAtTime(level, now + 0.035)
}

export function setMix(music: number, effects: number): void {
  const clamp = (value: number) => Math.min(100, Math.max(0, value))
  const silent = !musicGain && !effectsGain
  musicGain = clamp(music) * 0.009
  effectsGain = clamp(effects) / 70
  if (!mixer) {
    if (interacted) initAudio()
    return
  }
  ramp(mixer.music, musicGain)
  ramp(mixer.effects, effectsGain)
  if (!effectsGain) {
    for (const voice of voices) voice.stop(mixer.context.currentTime + 0.035)
  }
  if (silent !== (!musicGain && !effectsGain)) syncPlayback()
  else scheduleMusic()
}

// Fast frequency sweeps give each interaction a rounded, water-drop attack.
function bubble({ context, effects }: Mixer, from: number, to: number, duration: number, gain: number, delay = 0) {
  const at = context.currentTime + delay
  const voice = context.createOscillator()
  const volume = context.createGain()
  voice.frequency.setValueAtTime(from, at)
  voice.frequency.exponentialRampToValueAtTime(to, at + duration * 0.4)
  volume.gain.setValueAtTime(0, at)
  volume.gain.linearRampToValueAtTime(gain, at + 0.005)
  volume.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  voice.connect(volume).connect(effects)
  voices.add(voice)
  voice.onended = () => voices.delete(voice)
  voice.start(at)
  voice.stop(at + duration)
}

export function playSound(event: Cue): void {
  if (!enabled || !effectsGain || document.hidden || !mixer) return
  const bus = mixer
  if (event === 'match' || event === 'win') {
    if (navigator.maxTouchPoints > 0) navigator.vibrate?.(event === 'match' ? 7 : 14)
    if (live) {
      chime(bus, event === 'win')
      return
    }
  }
  switch (event) {
    case 'tap':
      bubble(bus, 440, 315, 0.08, 0.055)
      break
    case 'pick':
      bubble(bus, 340, 625, 0.112, 0.065)
      break
    case 'drop':
      bubble(bus, 450, 230, 0.15, 0.095)
      break
    case 'undo':
      bubble(bus, 610, 325, 0.18, 0.074)
      break
    case 'error':
      bubble(bus, 245, 142, 0.22, 0.108)
      break
    case 'page':
      bubble(bus, 410, 235, 0.16, 0.047)
      bubble(bus, 305, 495, 0.13, 0.036, 0.06)
      break
    case 'reset':
      bubble(bus, 630, 290, 0.14, 0.055)
      bubble(bus, 480, 230, 0.16, 0.045, 0.075)
      bubble(bus, 270, 510, 0.12, 0.04, 0.25)
      break
    case 'next':
      bubble(bus, 510, 260, 0.16, 0.049)
      bubble(bus, 175, 345, 0.32, 0.036, 0.125)
      bubble(bus, 285, 710, 0.24, 0.053, 0.165)
      break
    case 'rotate':
      bubble(bus, 305, 435, 0.11, 0.067)
      bubble(bus, 400, 795, 0.1, 0.049, 0.049)
      break
    case 'hint':
      bubble(bus, 715, 1040, 0.2, 0.044)
      bubble(bus, 440, 705, 0.25, 0.05, 0.112)
      break
    case 'match':
      bubble(bus, 155, 260, 0.28, 0.049)
      bubble(bus, 320, 710, 0.18, 0.084)
      bubble(bus, 570, 935, 0.26, 0.056, 0.074)
      break
    case 'win':
      bubble(bus, 145, 280, 0.45, 0.066)
      bubble(bus, 300, 570, 0.22, 0.095)
      bubble(bus, 605, 910, 0.32, 0.056, 0.084)
      bubble(bus, 440, 735, 0.29, 0.071, 0.22)
      bubble(bus, 780, 1130, 0.31, 0.039, 0.31)
      bubble(bus, 335, 480, 0.47, 0.031, 0.5)
      bubble(bus, 665, 990, 0.37, 0.033, 0.53)
      break
  }
}
