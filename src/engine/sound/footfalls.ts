import { clamp } from '../math.ts'
import type { Note } from './synth.ts'

export type Footing = 'grass'|'earth'|'stone'|'wood'|'sand'|'snow'|'water'

// One heel impulse and two material sounds. Keep the centre of a landing
// steady, but let the weight roll from heel to toe faster at a run.
export function footfall(surface: Footing, speed: number, landing: boolean, side: number, note: Note) {
  const pace = clamp(speed / 10)
  const pan = side * (landing ? .04 : .13)
  const weight = (landing ? 1.52 + .2 * pace : .46 + .42 * pace) * (.94 + Math.random() * .12)
  const pitch = (landing ? .91 : 1 + .023 * side) * (.95 + Math.random() * .1)
  const roll = (.044 - .023 * pace) * (.83 + Math.random() * .34)
  const stretch = landing ? 1.62 : 1.07 - .2 * pace
  const hit: Note = (color, hz, length, gain, shape = {}) => {
    note(color, hz * pitch, length * stretch, gain * weight, {
      ...shape, pan, end: shape.end && shape.end * pitch,
    })
  }

  // On landing the other foot catches the weight a little later. A low
  // noise burst gives it mass without doubling the pitched heel.
  if (landing) {
    note('noise', 548 * pitch, .238, .123 * weight, {
      pan: -pan, delay: roll * .74, attack: .007, end: 116, slide: .083,
    })
  }

  switch (surface) {
    case 'grass':
      // A padded heel, blades folding down, then a softer flick back up.
      hit('skin', 139, .126, .063, { attack: .009, end: 63, slide: .045 })
      hit('noise', 1230, .124, .106, { attack: .013, end: 380 })
      hit('noise', 1710, .149, .063, { delay: roll, attack: .018, end: 3680, q: 1.3 })
      break
    case 'earth':
      hit('skin', 164, .146, .082, { end: 68, slide: .046 })
      hit('noise', 870, .142, .165, { end: 192 })
      hit('noise', 2510, .084, .071, { delay: roll, end: 970 })
      break
    case 'stone':
      // A hard sole clicks twice, with a short, narrow reflection off the slab.
      hit('skin', 213, .107, .076, { attack: .002, end: 92, slide: .025 })
      hit('noise', 3420, .054, .109, { attack: .001, end: 1170 })
      hit('noise', 1620, .091, .127, { delay: roll * .65, q: 4.6, attack: .002 })
      break
    case 'wood':
      // Hollow board resonance below a short, inharmonic knock.
      hit('wood', 182, .183, .068, { end: 143, slide: .034 })
      hit('noise', 1380, .076, .097, { attack: .002, end: 480 })
      hit('wood', 479, .087, .032, { delay: roll * .47, end: 412 })
      break
    case 'sand':
      hit('skin', 122, .105, .055, { attack: .011, end: 61 })
      hit('noise', 580, .173, .134, { attack: .014, end: 1280 })
      hit('noise', 3920, .192, .076, { delay: roll, attack: .027, end: 970, q: .93 })
      break
    case 'snow':
      // Break the crust first, then squeeze out a muffled rising crunch.
      hit('skin', 146, .119, .058, { attack: .008, end: 74, slide: .035 })
      hit('noise', 2950, .078, .093, { end: 610, q: 1.44 })
      hit('noise', 795, .163, .184, { delay: roll, attack: .014, end: 2110, q: 3.6 })
      break
    case 'water':
      // A fan of spray turns back down just as an air pocket surfaces.
      hit('noise', 380, .201, .182, { attack: .009, end: 2490 })
      hit('noise', 3570, .184, .089, { delay: roll, attack: .012, end: 640 })
      hit('skin', 343 + Math.random() * 225, .073, .041, { delay: roll * 1.9, end: 891 })
      break
  }
}
