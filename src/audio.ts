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

async function startAmbience({ context, music }: Mixer) {
  const response = await fetch('./audio/lagoon.mp3')
  if (!response.ok) return
  const source = context.createBufferSource()
  source.buffer = await context.decodeAudioData(await response.arrayBuffer())
  // Half a second of repeated audio on either side keeps MP3 padding outside the loop.
  source.loop = true
  source.loopStart = 0.5
  source.loopEnd = 70.5
  const volume = context.createGain()
  volume.gain.setValueAtTime(0, context.currentTime)
  volume.gain.linearRampToValueAtTime(1, context.currentTime + 1.6)
  source.connect(volume).connect(music)
  source.start(0, 68)
}

function syncPlayback() {
  if (!mixer) return
  const { context, output } = mixer
  const audible = enabled && !document.hidden && (musicGain > 0 || effectsGain > 0)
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
  } catch {
    return // Audio may be unavailable in a restricted browser.
  }
  document.addEventListener('visibilitychange', syncPlayback)
  syncPlayback()
  // A missing or unsupported background track must not disable the interaction cues.
  void startAmbience(mixer).catch(() => {})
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
