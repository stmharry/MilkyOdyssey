import { strict as assert } from 'node:assert'
import test from 'node:test'
import { footfall, type Footing } from '../src/engine/sound/footfalls.ts'
import type { Color, Shape } from '../src/engine/sound/synth.ts'

const surfaces: Footing[] = ['grass', 'earth', 'stone', 'wood', 'sand', 'snow', 'water']

function record(surface: Footing, speed: number, landing = false, side = 1) {
  const notes: { color: Color | 'noise', hz: number, length: number, gain: number, shape: Shape }[] = []
  footfall(surface, speed, landing, side, (color, hz, length, gain, shape = {}) => {
    notes.push({ color, hz, length, gain, shape })
  })
  return notes
}

test('the seven surfaces differ in texture and pitch contour even with variation disabled', t => {
  t.mock.method(Math, 'random', () => .5)
  const textures = new Set<string>()
  for (const surface of surfaces) {
    const notes = record(surface, 5)
    assert.ok(notes.some(n => n.color === 'noise' && !n.shape.delay))
    assert.ok(notes.some(n => n.shape.delay))
    textures.add(notes.map(({ color, hz, shape }) =>
      [color, Math.sign((shape.end ?? hz) - hz), (shape.q ?? 0) > 2].join()).join('/'))
  }
  assert.equal(textures.size, surfaces.length)
})

test('running shortens the roll and a standing jump still has a heavy landing', t => {
  t.mock.method(Math, 'random', () => .5)
  for (const surface of surfaces) {
    const walk = record(surface, 1, false, -1)
    const run = record(surface, 10)
    const land = record(surface, 0, true)
    const level = (notes: typeof walk) => notes.reduce((sum, n) => sum + n.gain, 0)
    const last = (notes: typeof walk) => Math.max(...notes.map(n => n.shape.delay ?? 0))
    assert.ok(level(walk) < level(run) && level(run) < level(land), surface)
    assert.ok(last(run) < last(walk), surface)
    assert.ok(walk.every(n => n.shape.pan! < 0) && run.every(n => n.shape.pan! > 0))
    assert.ok(land.every(n => Math.abs(n.shape.pan!) < .1))
  }
})

test('even at the extremes of variation each contact stays short and leaves room for combat', t => {
  for (const variation of [0, 1]) {
    const rng = t.mock.method(Math, 'random', () => variation)
    for (const surface of surfaces) for (const speed of [0, 10]) for (const landing of [false, true]) {
      const notes = record(surface, speed, landing)
      assert.ok(notes.length <= (landing ? 4 : 3))
      for (const { hz, length, gain, shape } of notes) {
        const { attack = .004, delay = 0, end = hz, slide = 0 } = shape
        assert.ok(hz > 45 && hz < 4500 && end > 45 && end < 4500)
        assert.ok(gain > 0 && gain < (landing ? .35 : .18))
        assert.ok(delay >= 0 && delay + length < (landing ? .38 : .26))
        assert.ok(attack > 0 && attack < length - .005 && slide < length)
      }
    }
    rng.mock.restore()
  }
})
