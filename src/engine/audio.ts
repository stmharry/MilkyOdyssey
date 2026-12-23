import type { Role } from '../game/roster.ts'
import { clamp } from './math.ts'
import { effect, greeting, type Cue } from './sound/cues.ts'
import { footfall, type Footing } from './sound/footfalls.ts'
import { score, type Mood } from './sound/score.ts'
import { ring } from './sound/chimes.ts'
import { patch, Synth } from './sound/synth.ts'

export type { Cue } from './sound/cues.ts'

function bed(synth: Synth, hz: number, q: number, pan: number) {
  const ctx = synth.context
  const noise = ctx.createBufferSource()
  noise.buffer = synth.noise
  noise.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = hz
  filter.Q.value = q
  const level = ctx.createGain()
  level.gain.value = 0
  const stereo = ctx.createStereoPanner()
  stereo.pan.value = pan
  noise.connect(filter).connect(level).connect(stereo).connect(synth.wildlife)
  noise.start(0, Math.random() * synth.noise.duration)
  return { noise, volume: level.gain, frequency: filter.frequency }
}

export function graph<C extends BaseAudioContext>(ctx: C) {
  const master = ctx.createGain()
  master.gain.value = 0
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -10
  compressor.knee.value = 10
  compressor.ratio.value = 9
  compressor.attack.value = .003
  compressor.release.value = .16
  const synth = new Synth(ctx, compressor)
  const depth = ctx.createBiquadFilter()
  depth.type = 'lowpass'
  depth.frequency.value = Math.min(20500, ctx.sampleRate * .49)
  depth.Q.value = .025
  compressor.connect(depth).connect(master).connect(ctx.destination)
  const water = bed(synth, 1180, .77, -.46)
  const wind = bed(synth, 311, 1.07, .27)
  const night = bed(synth, 3730, 12, .56)
  return { ctx, synth, master, water, wind, night, depth }
}

/** All public calls except unlock can safely run before the first touch. */
export class Soundscape {
  private audio?: ReturnType<typeof graph<AudioContext>>
  private disposed = false
  private paused = false
  private timer?: ReturnType<typeof setInterval>
  private suspension?: ReturnType<typeof setTimeout>
  private volume = { master: .85, music: .72, effects: .88 }
  private playingChimes = false
  private water = 0
  private submerged = false
  private wind = 0
  private night = 0
  private region = 0
  private mood: Mood = 'title'
  private music = score(this.region, this.mood)
  private step = 0
  private nextNote = 0
  private nextBed = 0
  private nextCall = 2.8

  unlock(): void {
    if (this.disposed || typeof window === 'undefined') return
    if (!this.audio) {
      const Context = window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Context) return
      let ctx: AudioContext | undefined
      try {
        ctx = new Context({ latencyHint: 'interactive' })
        this.audio = graph(ctx)
      } catch {
        void ctx?.close().catch(() => {})
        return
      }
      const audio = this.audio
      audio.ctx.onstatechange = () => {
        // WebKit adds "interrupted" during calls, route changes and backgrounding.
        // A failed resume can be retried directly from the next trusted gesture.
        if ((audio.ctx.state as string) === 'interrupted' && !this.paused) this.resume()
      }
      this.applyVolume()
      if (this.paused) this.suspend()
    }
    if (!this.paused) this.resume()
  }

  private resume() {
    const ctx = this.audio?.ctx
    if (!ctx || ctx.state === 'closed') return
    this.timer ??= setInterval(() => this.tick(), 55)
    if (ctx.state !== 'running') void ctx.resume().then(() => this.tick()).catch(() => {})
    else this.tick()
  }

  private suspend() {
    const ctx = this.audio?.ctx
    if (!ctx) return
    // A rapid unpause can race a pending native suspend on mobile.
    void ctx.suspend().then(() => {
      if (!this.paused && this.audio?.ctx === ctx) this.resume()
    }).catch(() => {})
  }

  setVolume(master: number, music: number, effects: number): void {
    this.volume = { master: clamp(master), music: clamp(music), effects: clamp(effects) }
    this.applyVolume()
  }

  private applyVolume() {
    if (!this.audio) return
    const { master, synth, ctx } = this.audio
    const now = ctx.currentTime
    master.gain.setTargetAtTime(this.paused ? 0 : this.volume.master, now, .014)
    synth.music.gain.setTargetAtTime(this.volume.music * (this.playingChimes ? .12 : 1), now, .075)
    synth.effects.gain.setTargetAtTime(this.volume.effects, now, .032)
  }

  scene(region: number, mood: Mood): void {
    region = clamp(Math.trunc(region), 0, 6)
    if (region === this.region && mood === this.mood) return
    this.region = region
    this.mood = mood
    this.music = score(region, mood)
    this.step = 0
    this.nextNote = 0
    this.audio?.synth.fade('music', .23)
    this.tick()
  }

  ambience(water: number, wind: number, night: number, submerged = false): void {
    if (this.audio && this.submerged !== submerged) {
      this.submerged = submerged
      const { ctx, depth } = this.audio
      depth.frequency.setTargetAtTime(submerged ? 1130 : Math.min(20500, ctx.sampleRate*.49), ctx.currentTime, .086)
    }
    this.water = clamp(water)
    this.wind = clamp(wind)
    this.night = clamp(night)
  }

  play(cue: Cue, pan = 0, gain = 1, pitch = 1): void {
    if (!this.audio || this.paused || !this.volume.effects || !this.volume.master) return
    const { synth, ctx } = this.audio
    effect(cue, patch(synth, 'effects', ctx.currentTime + .005, clamp(pan, -1, 1), clamp(gain, 0, 2), clamp(pitch, .25, 4)))
  }

  instrument(active: boolean) {
    if (this.playingChimes === active) return
    this.playingChimes = active
    this.applyVolume()
  }

  ring(key: number) {
    if (!this.audio || this.paused || !this.volume.effects || !this.volume.master) return
    const { synth, ctx } = this.audio
    ring(patch(synth, 'effects', ctx.currentTime + .005), key)
  }

  footfall(surface: Footing, speed: number, landing: boolean, side: number): void {
    if (!this.audio || this.paused || !this.volume.effects || !this.volume.master) return
    const { synth, ctx } = this.audio
    footfall(surface, speed, landing, side, patch(synth, 'effects', ctx.currentTime + .005))
  }

  voice(role: Role, pan = 0): void {
    if (!this.audio || this.paused || !this.volume.effects || !this.volume.master) return
    const { synth, ctx } = this.audio
    greeting(role, patch(synth, 'effects', ctx.currentTime + .005, clamp(pan, -1, 1)))
  }

  private tick() {
    const audio = this.audio
    if (!audio || this.paused || audio.ctx.state !== 'running') return
    const now = audio.ctx.currentTime
    // Schedule against the audio clock. Do not replay a backlog after a frame stall.
    if (this.nextNote < now) this.nextNote = now + .02
    while (this.nextNote < now + .17) {
      if (this.volume.music && this.volume.master) {
        this.music.play(this.step, patch(audio.synth, 'music', this.nextNote))
      }
      this.nextNote += this.music.eighth
      this.step++
    }
    if (now < this.nextBed) return
    this.nextBed = now + .18
    const gust = .62 + .23 * Math.sin(now * .68) + .15 * Math.sin(now * 1.57)
    const intensity = this.mood === 'boss' || this.mood === 'fury' || this.mood === 'battle' ? .54 : this.mood === 'ending' ? .47 : 1
    audio.wind.volume.setTargetAtTime(.15 * this.wind * gust * intensity, now, .29)
    audio.wind.frequency.setTargetAtTime(149 + gust * 374, now, .39)
    audio.water.volume.setTargetAtTime(.084 * this.water * intensity, now, .16)
    audio.water.frequency.setTargetAtTime(1160 + 440 * Math.sin(now * 1.8), now, .24)
    audio.night.volume.setTargetAtTime(.046 * this.night * intensity, now, .34)

    if (now < this.nextCall) return
    this.nextCall = now + 2.8 + Math.random() * 5.1
    if (intensity < 1 || !this.volume.effects || !this.volume.master) return
    const call = patch(audio.synth, 'wildlife', now + .03, Math.random() * 1.52 - .76)
    if (this.night > Math.random()) {
      for (let i = 0; i < 4; i++) {
        call('noise', 3650, .096, .09 * this.night, { q: 22, delay: i * .148, end: 3980 })
      }
    } else if (this.water > Math.random()) {
      const croak = 158 + 70 * Math.random()
      for (const delay of [0, .26]) {
        call('vowel', croak, .208, .048 * this.water, { delay, attack: .044, end: croak * .68 })
      }
    } else if (this.region < 2 && this.wind + this.water > 0) {
      const hz = 1120 + Math.random() * 550
      call('reed', hz, .17, .023, { attack: .038, end: hz * 1.39 })
      call('reed', hz * 1.33, .25, .017, { delay: .21, attack: .052, end: hz * .92 })
    }
  }

  pause(paused: boolean): void {
    if (this.paused === paused) return
    this.paused = paused
    clearTimeout(this.suspension)
    this.applyVolume()
    if (!this.audio) return
    if (paused) {
      clearInterval(this.timer)
      this.timer = undefined
      // Fade to silence before freezing the transport, including delayed cues.
      this.suspension = setTimeout(() => this.suspend(), 84)
    } else {
      this.resume()
    }
  }

  dispose(): void {
    this.disposed = true
    clearInterval(this.timer)
    clearTimeout(this.suspension)
    if (!this.audio) return
    const { ctx, water, wind, night, master } = this.audio
    this.audio = undefined
    ctx.onstatechange = null
    for (const layer of [water, wind, night]) layer.noise.stop()
    master.disconnect()
    void ctx.close().catch(() => {})
  }
}
