import type { Note } from './synth.ts'

export type Mood = 'explore' | 'battle' | 'boss' | 'story' | 'title' | 'ending'

// Tonic (MIDI), pentatonic colours, tempo and bass movement for each landscape.
// The river call rises by one step, reaches for the sixth, then falls back home.
const lands = [
  { key: 62, scale: [0, 2, 4, 7, 9],  bpm: 80, bass: [0, 4, 1, 3, 4, 1, 3, 0] }, // village
  { key: 57, scale: [0, 3, 5, 7, 10], bpm: 68, bass: [0, 2, 4, 0, 2, 1, 3, 0] }, // mist
  { key: 59, scale: [0, 1, 4, 7, 8],  bpm: 92, bass: [0, 1, 3, 0, 4, 1, 3, 0] }, // sand
  { key: 55, scale: [0, 2, 3, 7, 10], bpm: 61, bass: [0, 4, 2, 3, 4, 2, 1, 0] }, // drowned city
  { key: 65, scale: [0, 2, 5, 7, 9],  bpm: 66, bass: [0, 3, 4, 2, 1, 4, 3, 0] }, // snow
  { key: 56, scale: [0, 1, 5, 6, 10], bpm: 76, bass: [0, 0, 4, 3, 0, 2, 1, 0] }, // corruption
  { key: 62, scale: [0, 2, 3, 7, 9],  bpm: 73, bass: [0, 4, 2, 1, 3, 2, 4, 0] }, // sigma
]
type Phrase = [eighth: number, degree: number, duration: number][]
// A pair of eight-bar verses. Keep the gaps for the answering string.
const call: Phrase = [
  [0,0,2.6], [3,1,.9], [4,4,4.3], [9,3,2], [12,2,1.4], [14,1,2.7],
  [18,0,3.5], [23,-2,.9], [24,1,4.6],
  [32,0,2.4], [35,1,.9], [36,4,2.8], [39,5,3], [43,4,.9], [44,3,2.6],
  [48,2,2.5], [51,1,2.8], [55,-2,.9], [56,0,5.6],
]
const answer: Phrase = [
  [4,3,2.6], [7,4,2.8], [11,5,.9], [12,6,3.8], [17,5,1.8], [19,4,3.8],
  [24,3,1.6], [26,1,4.1],
  [33,4,3.6], [37,3,1.8], [39,2,2.4], [42,1,1.6], [44,0,3.4],
  [50,-2,2.5], [53,1,1.6], [55,0,6.3],
]
const reply: Phrase = [[7, 1, 2], [11, 0, 2], [16, -2, 2], [22, 1, 2],
  [27, 3, 2], [29, 1, 2], [30, 0, 2], [40, 0, 2], [46, 1, 2],
  [49, -2, 2], [54, -1, 2], [59, 2, 2], [61, 1, 2]]

function pluck(note: Note, hz: number, amplitude: number, delay: number, pan: number) {
  note('silk', hz * 1.013, 1.42, amplitude, { delay, pan, end: hz, slide: .046 })
  note('wood', hz * 2.009, .26, amplitude * .38, { delay, pan })
}

export function score(region: number, mood: Mood) {
  const land = lands[mood === 'ending' || mood === 'title' ? 0 : region]
  const boss = mood === 'boss'
  const combat = boss || mood === 'battle'
  const story = mood === 'story'
  const bpm = boss ? 138 : combat ? 110 + region * 2 : story ? 60 : mood === 'ending' ? 70 : land.bpm
  const eighth = 30 / bpm
  const frequency = (degree: number) => {
    const octave = Math.floor(degree / 5)
    const midi = land.key + land.scale[degree - octave * 5] + 12 * octave
    return 440 * 2 ** ((midi - 69) / 12)
  }
  const play = (step: number, note: Note) => {
    const beat = step % 8
    const bar = Math.floor(step / 8) % 8
    const second = Math.floor(step / 64) % 2 === 1
    const swell = .78 + .22 * Math.sin(Math.PI * (step % 64) / 64)
    const bass = land.bass[bar] - 10
    if (beat === 0) {
      const hz = frequency(bass)
      note('bow', hz, eighth * 8.7, .103 * swell, { attack: combat ? .05 : .39 })
      if (!story) note('reed', hz * 2.997, eighth * 7.9, .038 * swell, { attack: .61, pan: .26 })
    }

    // Let the lead rest on alternate story phrases. In the snow and ruins
    // the plucked double arrives late like a reflection across the valley.
    const lead = (second ? answer : call).find(([at]) => at === step % 64)
    if (lead && !(story && (bar < 4) === second)) {
      const [, degree, span] = lead
      const hz = frequency(degree)
      const length = eighth * span
      const strength = (story ? .058 : combat ? .115 : .096) * swell
      const bowed = (region === 3 || region === 5 || boss) && mood !== 'ending'
      note(bowed ? 'bow' : 'reed', hz * (span > 2 ? .957 : .99), length, strength,
        { end: hz, slide: .085, attack: Math.min(.17, length * .23), pan: -.13 })
      if (!bowed) note('noise', hz * 4, length * .65, strength * .42, { attack: .07, q: 3, pan: -.13 })
      if (region === 4 || region === 3 || mood === 'ending' || mood === 'title') {
        pluck(note, hz * 2, .043, region === 3 || region === 4 ? eighth * .73 : .026, .37)
      }
    }
    const echo = reply.find(([at]) => at === step % 64)
    if (echo && !story && !combat) {
      pluck(note, frequency(echo[1] + (second ? 0 : -5)), .076 * swell, .025, .42)
    }
    if (combat) {
      // Three, three, two. Drop the last stroke before the theme returns.
      if (beat === 0 || beat === 3 || (beat === 6 && bar !== 7)) {
        const accent = beat === 0 ? 1 : .67
        note('skin', boss ? 151 : 192, .51, .21 * accent, { end: boss ? 45 : 64, slide: .102 })
        note('noise', 1290, .19, .107 * accent, { end: 240 })
      }
      if ((beat % 2 === 0 || boss) && !(bar === 7 && beat > 3)) {
        pluck(note, frequency(bass + [5, 5, 8, 7, 5, 8, 10, 8][beat]), beat % 2 ? .049 : .09, .01, -.32)
      }
      if (beat === 4 || (bar % 2 === 1 && beat === 7)) {
        note('wood', 418, .16, .074, { end: 296, pan: .24 })
        note('noise', 3700, .12, .07, { pan: .24 })
      }
    } else if (beat === 0 || (!story && beat === 5 && bar !== 7)) {
      pluck(note, frequency(bass + (beat ? 8 : 5)), story ? .047 : .079, .012, -.36)
      if (region === 2 && !story) note('skin', 122, .42, .095, { end: 73, slide: .065 })
    }
  }
  return { eighth, play }
}
