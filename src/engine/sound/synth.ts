import { clamp, random } from '../math.ts'

// Relative partials. Leave headroom for the pick, breath and body transients.
const harmonics = {
  silk: [1, .64, .29, .08, .2, .13, .04, .03, .06, .02],
  reed: [1, .22, .13, .054, .03, .012],
  bow:  [1, .43, .29, .17, .08, .04, .03],
  wood: [1, .13, .33, .04, .08],
  skin: [1, .24, .09, .04],
  vowel: [1, .61, .44, .66, .37, .13, .08, .18, .11, .04, .02],
}
export type Color = keyof typeof harmonics
export interface Shape {
  delay?: number
  pan?: number
  attack?: number
  end?: number
  // Time in seconds to reach the final pitch.
  slide?: number
  q?: number
}
export type Lane = 'music' | 'effects' | 'wildlife'
const limits = { music: 20, effects: 24, wildlife: 5 }
interface Voice {
  source: AudioScheduledSourceNode
  level: GainNode
  start: number
  stop: number
}

/** One bounded pool per mix layer. The score and wildlife cannot steal a hit. */
export class Synth {
  readonly context: BaseAudioContext
  readonly noise: AudioBuffer
  readonly music: GainNode
  readonly effects: GainNode
  readonly wildlife: GainNode
  private waves = new Map<Color, PeriodicWave>()
  private voices: Record<Lane, Set<Voice>> = {
    music: new Set(), effects: new Set(), wildlife: new Set(),
  }

  constructor(context: BaseAudioContext, output: AudioNode) {
    this.context = context
    this.music = context.createGain()
    this.effects = context.createGain()
    this.wildlife = context.createGain()
    this.wildlife.connect(this.effects)
    this.music.connect(output)
    this.effects.connect(output)
    const rng = random(727)
    this.noise = context.createBuffer(1, 48000, 24000)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = rng(-1, 1)

    // Two dark, offset reflections keep the centre clear on phone speakers.
    const room = context.createBiquadFilter()
    room.frequency.value = 2900
    this.music.connect(room)
    const send = context.createGain()
    send.gain.value = .38
    this.effects.connect(send).connect(room)
    for (const side of [-1, 1]) {
      const echo = context.createDelay(.5)
      echo.delayTime.value = side < 0 ? .179 : .271
      const wet = context.createGain()
      wet.gain.value = .135
      const pan = context.createStereoPanner()
      pan.pan.value = side * .77
      const returnGain = context.createGain()
      returnGain.gain.value = .29
      room.connect(echo).connect(wet).connect(pan).connect(output)
      echo.connect(returnGain).connect(echo)
    }
  }

  private release(pool: Set<Voice>, voice: Voice, fade: number) {
    const now = this.context.currentTime
    const { source, level, start, stop } = voice
    pool.delete(voice)
    if (stop <= now) return
    if (start >= now) {
      source.stop(now)
      return
    }
    const volume = level.gain
    const value = volume.value
    volume.cancelScheduledValues(now)
    volume.setValueAtTime(value, now)
    volume.linearRampToValueAtTime(0, now + fade)
    source.stop(Math.min(stop, now + fade))
  }

  fade(lane: Lane, seconds: number) {
    const pool = this.voices[lane]
    for (const voice of pool) this.release(pool, voice, seconds)
  }

  note(lane: Lane, color: Color | 'noise', start: number, hz: number,
       length: number, gain: number, shape: Shape, pitch: number, pan: number) {
    if (gain <= 0) return
    const pool = this.voices[lane]
    if (pool.size >= limits[lane]) {
      const oldest = pool.values().next().value
      if (oldest) this.release(pool, oldest, .012)
    }
    const ctx = this.context
    const level = ctx.createGain()
    const stop = start + length
    const attack = Math.min(shape.attack ?? .004, length * .6)
    const sustained = color === 'reed' || color === 'bow' || color === 'vowel'
    let source: AudioScheduledSourceNode
    let frequency: AudioParam
    if (color === 'noise') {
      const hiss = ctx.createBufferSource()
      hiss.buffer = this.noise
      hiss.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = shape.q ?? .76
      frequency = filter.frequency
      hiss.connect(filter).connect(level)
      hiss.start(start, Math.random() * this.noise.duration)
      source = hiss
    } else {
      const oscillator = ctx.createOscillator()
      let wave = this.waves.get(color)
      if (!wave) {
        const partials = new Float32Array([0, ...harmonics[color]])
        wave = ctx.createPeriodicWave(new Float32Array(partials.length), partials)
        this.waves.set(color, wave)
      }
      oscillator.setPeriodicWave(wave)
      frequency = oscillator.frequency
      // Shallow vibrato enters after the breath settles.
      if (sustained && length > .45) {
        for (let n = 0; n * .097 + .22 < length; n++) {
          oscillator.detune.linearRampToValueAtTime(n === 0 ? 0 : n % 2 ? 8 : -8, start + .22 + n * .097)
        }
      }
      if (color === 'silk' && length > .3) {
        // The pick excites upper harmonics that decay faster than the string.
        const damper = ctx.createBiquadFilter()
        damper.type = 'lowpass'
        damper.Q.value = -.5
        damper.frequency.setValueAtTime(7400, start)
        damper.frequency.exponentialRampToValueAtTime(clamp(hz * pitch * 2, 620, 5700), start + .34)
        oscillator.connect(damper).connect(level)
      } else {
        oscillator.connect(level)
      }
      oscillator.start(start)
      source = oscillator
    }
    frequency.setValueAtTime(clamp(hz * pitch, 24, 11000), start)
    if (shape.end) {
      frequency.exponentialRampToValueAtTime(clamp(shape.end * pitch, 24, 11000),
        start + (shape.slide ?? length * .78))
    }
    const volume = level.gain
    volume.setValueAtTime(0, start)
    volume.linearRampToValueAtTime(gain, start + attack)
    if (sustained) volume.linearRampToValueAtTime(gain * .71, start + length * .69)
    volume.exponentialRampToValueAtTime(Math.max(.00001, gain * .012), stop - .005)
    volume.linearRampToValueAtTime(0, stop)
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = clamp(pan, -1, 1)
    level.connect(stereo).connect(this[lane])
    const voice = { source, level, start, stop }
    pool.add(voice)
    source.onended = () => {
      pool.delete(voice)
      source.disconnect()
      level.disconnect()
      stereo.disconnect()
    }
    source.stop(stop)
  }
}

// A patch shares an onset, tuning and position across all its layers.
export function patch(synth: Synth, lane: Lane, time: number, pan = 0, gain = 1, pitch = 1) {
  return (color: Color | 'noise', hz: number, length: number, amplitude: number, shape: Shape = {}) =>
    synth.note(lane, color, time + (shape.delay ?? 0), hz, length, amplitude * gain,
      shape, pitch, pan + (shape.pan ?? 0))
}
export type Note = ReturnType<typeof patch>
