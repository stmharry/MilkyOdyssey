import { strict as assert } from 'node:assert'
import test from 'node:test'
import { effect, type Cue } from '../src/engine/sound/cues.ts'
import type { Color } from '../src/engine/sound/synth.ts'

const warnings: Cue[] = ['windArc', 'windLine', 'windWell', 'windEcho', 'evade']

function record(cue: Cue) {
  const notes: {
    color: Color | 'noise', hz: number, end: number, gain: number,
    delay: number, attack: number, length: number, slide: number,
  }[] = []
  effect(cue, (color, hz, length, gain, shape = {}) => {
    const { delay = 0, attack = .004, end = hz, slide = length * .78 } = shape
    notes.push({ color, hz, end, gain, delay, attack, length, slide })
  })
  return notes.sort((a, b) => a.delay - b.delay)
}

test('warnings keep short envelopes and reserve effects voices and headroom for contact', () => {
  for (const cue of warnings) {
    const notes = record(cue)
    assert.ok(notes.length > 0 && notes.length <= 3, cue)
    // Sum even non-overlapping peaks as a conservative gain budget.
    assert.ok(notes.reduce((sum, n) => sum + n.gain, 0) <= .4, cue)
    for (const { hz, end, gain, delay, attack, slide, length } of notes) {
      assert.ok(gain > 0 && gain <= .18, cue)
      assert.ok(hz >= 200 && end >= 200 && hz <= 4500 && end <= 4500, cue)
      assert.ok(attack > 0 && attack <= length * .6 && attack < length - .005, cue)
      assert.ok(slide > 0 && slide < length, cue)
      assert.ok(delay >= 0 && delay + length <= (cue === 'windEcho' ? .33 : .25), cue)
    }
  }
})

test('each warning has a distinct pitched contour in mono, even without noise or absolute tuning', () => {
  function contour(cue: Cue) {
    return record(cue).filter(n => n.color !== 'noise').map(({ color, hz, end }) =>
      color + (end > hz * 1.15 ? ' up' : end < hz * .85 ? ' down' : ' steady'))
  }
  const others: Cue[] = ['charge', 'coin', 'chime', 'perfect', 'win']
  const seen = new Set(others.map(cue => contour(cue).join()))
  for (const cue of warnings) {
    const signature = contour(cue).join()
    assert.ok(signature && !seen.has(signature), cue)
    seen.add(signature)
  }
})

test('the echo leaves the primary hit clear then answers twice, lower and softer', () => {
  const notes = record('windEcho')
  assert.equal(notes.length, 2)
  const [first, reply] = notes
  assert.ok(first.delay >= .09)
  assert.ok(reply.delay >= first.delay + first.length + .02)
  assert.ok(first.end < first.hz && reply.end < reply.hz)
  assert.ok(reply.hz < first.hz * .8 && reply.gain < first.gain)
})

test('the dodge opportunity is one immediate dry tap with no answering bell', () => {
  const notes = record('evade')
  assert.ok(notes.every(n => n.delay === 0 && n.attack <= .003 && n.length <= .07))
  assert.ok(notes.reduce((sum, n) => sum + n.gain, 0) <= .2)
})
