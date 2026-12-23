import { strict as assert } from 'node:assert'
import test from 'node:test'
import { ring, song } from '../src/engine/sound/chimes.ts'
import type { Color, Note, Shape } from '../src/engine/sound/synth.ts'

function record(key: number) {
  const voices: { color: Color | 'noise', hz: number, length: number, gain: number, shape: Shape }[] = []
  const note: Note = (color, hz, length, gain, shape = {}) => {
    voices.push({ color, hz, length, gain, shape })
  }
  ring(note, key)
  return voices
}

const keys = [0, 1, 2, 3, 4, 5, 6]

test('the strongest tones climb the village pentatonic from left to right', () => {
  const bodies = keys.map(key => record(key).reduce((a, b) => a.gain > b.gain ? a : b))
  const tuning = [62, 64, 66, 69, 71, 74, 76]
  let previous = -1
  for (const [key, { color, hz, shape, length }] of bodies.entries()) {
    assert.notEqual(color, 'noise')
    assert.ok(Math.abs(69 + 12 * Math.log2(hz / 440) - tuning[key]) < .01)
    assert.equal(shape.end ?? hz, hz)
    assert.ok(length >= 1 && !shape.delay)
    const pan = shape.pan ?? 0
    assert.ok(pan > previous && Math.abs(pan) <= .3)
    previous = pan
  }
  assert.equal(bodies[3].shape.pan, 0)
})

test('each strike has a short breath and bright attack over a ringing body', () => {
  for (const key of keys) {
    const voices = record(key)
    assert.deepEqual(voices, record(key))
    assert.ok(voices.length <= 4)
    assert.ok(voices.some(v => v.color === 'noise' && v.length < .2))
    const body = voices.reduce((a, b) => a.gain > b.gain ? a : b)
    assert.ok(voices.some(v => v.color !== 'noise' && v.hz > 2 * body.hz &&
      v.length < .6 && (v.shape.attack ?? .004) <= .005))
    assert.ok(voices.reduce((sum, v) => sum + v.gain, 0) < .3)
    for (const { hz, length, gain, shape } of voices) {
      const { attack = .004, delay = 0, end = hz, slide = 0, pan = 0 } = shape
      assert.ok(hz >= 250 && hz <= 4200 && end >= 250 && end <= 4200)
      assert.ok(gain > 0 && Math.abs(pan) <= .35)
      assert.ok(attack > 0 && attack < length - .005 && slide < length)
      assert.ok(delay >= 0 && delay + length <= 2)
    }
  }
})

test('the phrase visits all seven keys, varies the pulse and lets the last D decay', () => {
  assert.deepEqual(new Set(song.map(([key]) => key)), new Set(keys))
  assert.ok(new Set(song.map(([, seconds]) => seconds)).size >= 3)
  const duration = song.reduce((sum, [, seconds]) => sum + seconds, 0)
  assert.ok(duration >= 9 && duration <= 15)
  const [last, hold] = song[song.length - 1]
  assert.equal(last, 0)
  assert.ok(record(last).every(v => (v.shape.delay ?? 0) + v.length <= hold))
})

test('overlapping tails leave headroom and spare effects voices throughout the tune', () => {
  let time = 0
  let pending: { stop: number, gain: number }[] = []
  for (const [key, seconds] of song) {
    assert.ok(seconds > 0)
    // Include the audio clock's lookahead when counting reserved voices.
    pending = pending.filter(v => v.stop > time - .17)
    for (const { length, gain, shape } of record(key)) {
      pending.push({ stop: time + (shape.delay ?? 0) + length, gain })
    }
    assert.ok(pending.length <= 18)
    // Bound even the undecayed gains of all voices still sounding at onset.
    const sounding = pending.filter(v => v.stop > time)
    assert.ok(sounding.reduce((sum, v) => sum + v.gain, 0) < 1)
    time += seconds
  }
})
