import type { Note } from './synth.ts'
import { feast, home, festival, regions } from './score/themes.ts'

export type Mood = 'explore' | 'battle' | 'boss' | 'fury' | 'story' | 'title' | 'ending' | 'home' | 'night'

const pitch = Array.from({ length: 100 }, (_, midi) => 440 * 2 ** ((midi - 69) / 12))
const pick = { pan: -.36, delay: .012 }
const right = { pan: .42, delay: .025 }
const leadBends = pitch.map(end => ({ end, slide: .085, attack: .12, pan: -.13 }))
const quickBends = pitch.map(end => ({ end, slide: .07, attack: .046, pan: -.13 }))
const breath = { attack: .07, q: 3, pan: -.13 }
const closeBow = { attack: .13, pan: .24 }
const taps = [{ pan: -.23 }, { pan: .23 }]

// Prepare the slides once. Playback just indexes the lines and patches.
function strings(pan: number, delay: number) {
  const pick = { pan, delay }
  return { pick, bends: pitch.map(end => ({ pan, delay, end, slide: .046 })) }
}
const leftStrings = strings(pick.pan, pick.delay)
const rightStrings = strings(right.pan, right.delay)
const titleStrings = strings(.37, .026)
const snowStrings = strings(.37, 30 / regions[4].bpm * .73)

function pluck(note: Note, midi: number, gain: number, length: number, part = leftStrings) {
  const hz = pitch[midi]
  note('silk', hz * 1.013, length, gain, part.bends[midi])
  note('wood', hz * 2.009, .21, gain * .38, part.pick)
}

// Each key is an eighth within a two-bar phrase, each value an interval
// above the bass in semitones. Leave the pickup into the next verse open.
const grounds: Record<number, number>[] = [
  { 0:12, 5:19, 8:12, 13:19 },                      // village
  { 0:12, 3:19, 6:24, 9:19, 12:12, 15:19 },         // forest
  { 0:12, 3:19, 6:12, 8:12, 11:24, 13:19, 15:12 },  // sand
  { 0:12, 12:19 },                                  // city
  { 0:12, 4:19, 14:12 },                            // snow
  { 0:12, 2:19, 5:12, 7:24, 10:19, 13:12 },         // orchard
  { 0:12, 4:19, 8:12, 12:19 },                      // clock
]
const breakfast: Record<number, number> = { 0:12, 2:19, 4:24, 7:19, 8:12, 11:19, 14:24 }
const sandDrum = { end: 73, slide: .065 }

function landscape(note: Note, region: number, step: number, bass: number, swell: number, atHome: boolean) {
  const pulse = step % 16
  const interval = (atHome ? breakfast : grounds[region])[pulse]
  if (interval && step % 64 < 60) {
    const length = region === 2 ? .69 : 1.42
    pluck(note, bass + interval, (region === 0 && !atHome ? .079 : .062) * swell, length)
    if (region === 2) note('skin', 122, .36, .089 * swell, sandDrum)
  }
  if (region === 6 && pulse % 2 === 0 && pulse !== 6 && step % 32 < 28) {
    // Dry and low, away from the bright bell used for the player's cue.
    const side = pulse % 4 ? 1 : 0
    note('wood', side ? 294 : 392, .105, .042 * swell, taps[side])
  }
}

// Shift the drum accents with the terrain. Phase two answers the low drum
// with a high stroke, and reverses the direction of the picked figure.
const accents = [
  [0,3,6,8,11,14], [0,3,6,9,12,14], [0,3,6,8,11,13,15], [0,4,7,8,12],
  [0,2,6,8,10,14], [0,2,5,7,10,13], [0,2,4,8,10,12,14],
]
const rising = [12,19,24,19,12,24,19,12]
const falling = [24,19,12,7,12,19,7,12]
const drum = { end: 64, slide: .092 }
const deep = { end: 45, slide: .102 }
const brush = { end: 240 }
const highDrum = { end: 132, slide: .06, pan: .24 }
const rim = { end: 296, pan: .24 }

function fight(note: Note, region: number, step: number, bass: number, boss: boolean, fury: boolean) {
  const beat = step % 8
  if (step % 64 >= 60) return
  const stroke = accents[region].includes(step % 16)
  if (stroke) {
    const accent = beat === 0 ? 1 : .68
    note('skin', boss ? 151 : 192, .4, .195 * accent, boss ? deep : drum)
    note('noise', 1290, .16, .089 * accent, brush)
  }
  if (beat % 2 === 0 || (boss && (fury || stroke || beat === 7))) {
    const interval = (fury ? falling : rising)[beat]
    // Short, single-course picking leaves room for the drum and the bow.
    note('silk', pitch[bass + interval], boss ? .47 : .69, beat % 2 ? .055 : .085, pick)
  }
  if (beat === 4 || (step % 16 === 15 && !stroke) || (fury && !stroke && (beat === 1 || beat === 5))) {
    note('wood', 418, .16, .072, rim)
    if (fury) note('skin', 254, .19, .092, highDrum)
  }
}

export function score(region: number, mood: Mood) {
  const night = mood === 'night'
  const ending = mood === 'ending' || night
  const story = mood === 'story'
  const fury = mood === 'fury'
  const boss = mood === 'boss' || fury
  const combat = boss || mood === 'battle'
  const atHome = mood === 'home'
  const land = mood === 'title' || atHome || ending ? 0 : region
  const theme = night ? festival : ending ? feast : atHome ? home : regions[land]
  const bpm = fury ? 152 : boss ? 138 : combat ? 110 + land * 2 : story ? 60 : theme.bpm
  const eighth = 30 / bpm
  const strength = story ? .048 : ending ? .065 : combat ? .115 : .096
  const bassShape = { attack: combat ? .05 : .39 }
  const fifth = { attack: .61, pan: .26 }
  const reflection = mood === 'title' ? titleStrings : snowStrings

  const play = (step: number, note: Note) => {
    const at = step % 128
    const bar = Math.floor(at / 8)
    const bass = theme.bass[bar]
    const swell = .78 + .22 * Math.sin(Math.PI * (at % 64) / 64)
    if (at % 8 === 0) {
      const gain = story ? .051 : ending ? .063 : .103
      note('bow', pitch[bass], eighth * (combat ? 7.6 : 8.7), gain * swell, bassShape)
      if (!story && !ending && (land === 0 || combat || bar % 2 === 0)) {
        note('reed', pitch[bass] * 2.997, eighth * 7.9, .038 * swell, fifth)
      }
    }

    // In phase two the answer takes over every fourth bar.
    const answering = fury && bar % 4 === 2
    const lead = answering ? theme.reply[at] : theme.song[at]
    // Dialogue enters over the bass alone. Between lines of the tune the
    // player can hear the greetings and the landscape again.
    if (lead && (!story || (bar % 4 === 1 || bar % 4 === 2))) {
      const [, midi, span] = lead
      const hz = pitch[midi]
      const length = eighth * span
      const color = answering ? 'reed' : boss ? 'bow' : theme.lead
      note(color, hz * (span > 2 && !ending ? .957 : .99), length, strength * swell,
        length < .45 ? quickBends[midi] : leadBends[midi])
      if (color === 'reed' && !ending && !story) {
        note('noise', hz * 4, length * .65, strength * swell * .42, breath)
      }
      if (mood === 'title' || (mood === 'explore' && land === 4 && span >= 4)) {
        pluck(note, midi + 12, mood === 'title' ? .043 : .033, 1.42, reflection)
      }
    }
    if (story) return
    if (combat) {
      fight(note, land, at, bass, boss, fury)
      return
    }

    const reply = theme.reply[at]
    if (reply) {
      const [, midi, span] = reply
      if (ending || atHome) {
        note('bow', pitch[midi], eighth * span, (ending ? .058 : .067) * swell, closeBow)
      } else if (land === 3) {
        note('skin', pitch[midi], eighth * span, .064 * swell, right)
        note('silk', pitch[midi] * 2, .45, .022 * swell, right)
      } else {
        pluck(note, midi, .076 * swell, Math.min(1.42, eighth * span * 1.9), rightStrings)
      }
    }
    if (night) {
      if (at % 8 === 0 && at < 120) pluck(note, bass + 12, .043 * swell, 1.65)
      if (at % 16 === 6) pluck(note, bass + 19, .031 * swell, 1.1, rightStrings)
      if (at % 16 === 10) pluck(note, bass + 24, .027 * swell, 1.73, snowStrings)
    } else if (ending) {
      // The clock's missing fourth tick becomes the low voice's entrance.
      // Two pairs of quiet wooden taps remain after the ticking stops.
      if (at === 0 || at === 2 || at === 4 || at === 32 || at === 33 || at === 64 || at === 65) {
        note('wood', at % 4 ? 294 : 392, .105, .032, taps[at % 4 ? 1 : 0])
      }
      if (at % 8 === 0 && at < 120) note('silk', pitch[bass + 12], 1.32, .048 * swell, pick)
    } else {
      landscape(note, land, at, bass, swell, atHome)
    }
  }
  return { eighth, play }
}
