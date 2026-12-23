import type { Note } from './synth.ts'

// The village pentatonic, D4 to E5. Shorter chimes speak a little faster.
const pitches = [62, 64, 66, 69, 71, 74, 76].map(midi => 440 * 2 ** ((midi - 69) / 12))

export function ring(note: Note, key: number): void {
  const hz = pitches[key]
  if (!hz) return
  const pan = (key - 3) * .09
  const length = 1.92 - .07 * key
  const gain = .132 - .003 * key

  // Two close modes beat gently as the body opens. Keep the split in Hz
  // so the little bells shimmer at the same rate as the large ones.
  note('skin', hz, length, gain, { pan, attack: .009 - .0008 * key })
  note('wood', hz + 1.6, length * .73, gain * .34, { pan: pan * .7, attack: .036 })

  // The inharmonic rim and the puff of air fade much faster than the body.
  note('skin', hz * 2.78, length * .26, gain * .31, {
    pan, attack: .002, end: hz * 2.75, slide: .055,
  })
  note('noise', hz * 6, .115, .044, { pan, attack: .003, end: hz * 2, q: 1.6 })
}

// Four bars at the village's 80 bpm. The second call reaches above the
// octave, then the last three steps ease back down to the long low D.
export const song: readonly (readonly [key: number, seconds: number])[] = [
  [0, .375], [2, .375], [3, 1.125], [2, .375], [1, .75],
  [4, .75], [3, .375], [1, .375], [2, 1.5],
  [3, .375], [4, .375], [6, 1.125], [5, .375], [4, .75],
  [3, .75], [2, .41], [1, .47], [0, 2],
]
