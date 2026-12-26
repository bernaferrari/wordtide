// Delay Web Audio setup until a gesture so an untouched board stays silent.
type Cue = 'pick' | 'drop' | 'rotate' | 'match' | 'win' | 'undo' | 'tap' | 'error' | 'hint' | 'next' | 'reset'

type Mixer = { context: AudioContext; output: GainNode }
let mixer: Mixer | undefined
let enabled = true
let interacted = false
let suspendTimer: number | undefined
const effects = new Set<OscillatorNode>()

async function startAmbience({ context, output }: Mixer) {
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
  volume.gain.linearRampToValueAtTime(0.36, context.currentTime + 1.6)
  source.connect(volume).connect(output)
  source.start(0, 68)
}

function syncPlayback() {
  if (!mixer) return
  const { context, output } = mixer
  const audible = enabled && !document.hidden
  window.clearTimeout(suspendTimer)
  output.gain.setTargetAtTime(audible ? 1 : 0, context.currentTime, 0.012)
  if (audible) {
    void context.resume().catch(() => {}) // Try again on the next gesture.
  } else {
    // Discard delayed celebration bubbles before suspending the audio clock.
    for (const voice of effects) voice.stop(context.currentTime + 0.06)
    suspendTimer = window.setTimeout(() => { void context.suspend() }, 80)
  }
}

export function initAudio(): void {
  interacted = true
  if (!enabled || document.hidden || !window.AudioContext) return
  if (mixer) {
    if (mixer.context.state !== 'running') syncPlayback()
    return
  }
  try {
    const context = new AudioContext()
    const output = context.createGain()
    output.connect(context.destination)
    mixer = { context, output }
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

// Fast frequency sweeps give each interaction a rounded, water-drop attack.
function bubble({ context, output }: Mixer, from: number, to: number, duration: number, gain: number, delay = 0) {
  const at = context.currentTime + delay
  const voice = context.createOscillator()
  const volume = context.createGain()
  voice.frequency.setValueAtTime(from, at)
  voice.frequency.exponentialRampToValueAtTime(to, at + duration * 0.4)
  volume.gain.setValueAtTime(0, at)
  volume.gain.linearRampToValueAtTime(gain, at + 0.005)
  volume.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  voice.connect(volume).connect(output)
  effects.add(voice)
  voice.onended = () => effects.delete(voice)
  voice.start(at)
  voice.stop(at + duration)
}

export function playSound(event: Cue): void {
  if (!enabled || document.hidden || !mixer) return
  const bus = mixer
  switch (event) {
    case 'tap': bubble(bus, 440, 315, 0.08, 0.055); break
    case 'pick': bubble(bus, 340, 625, 0.112, 0.065); break
    case 'drop': bubble(bus, 450, 230, 0.15, 0.095); break
    case 'undo': bubble(bus, 610, 325, 0.18, 0.074); break
    case 'error': bubble(bus, 245, 142, 0.22, 0.108); break
    case 'reset':
      bubble(bus, 630, 290, 0.14, 0.055)
      bubble(bus, 480, 230, 0.16, 0.045, 0.075)
      bubble(bus, 270, 510, 0.12, 0.04, 0.25)
      break
    case 'next':
      bubble(bus, 530, 335, 0.15, 0.04)
      bubble(bus, 285, 710, 0.23, 0.05, 0.135)
      break
    case 'rotate':
      bubble(bus, 305, 435, 0.11, 0.067)
      bubble(bus, 400, 795, 0.10, 0.049, 0.049)
      break
    case 'hint':
      bubble(bus, 715, 1040, 0.20, 0.044)
      bubble(bus, 440, 705, 0.25, 0.050, 0.112)
      break
    case 'match':
      bubble(bus, 320, 710, 0.18, 0.084)
      bubble(bus, 570, 965, 0.26, 0.067, 0.082)
      break
    case 'win':
      bubble(bus, 300, 570, 0.22, 0.095)
      bubble(bus, 605, 910, 0.32, 0.056, 0.084)
      bubble(bus, 440, 735, 0.29, 0.071, 0.22)
      bubble(bus, 780, 1220, 0.31, 0.042, 0.31)
      bubble(bus, 665, 1020, 0.37, 0.037, 0.53)
      break
  }
}
