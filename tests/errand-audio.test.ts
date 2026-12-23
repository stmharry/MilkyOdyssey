import { strict as assert } from 'node:assert'
import test from 'node:test'
import { effect, type Cue } from '../src/engine/sound/cues.ts'
import type { Color } from '../src/engine/sound/synth.ts'

function record(cue: Cue) {
  const notes: {
    color: Color | 'noise', at: number, stop: number, attack: number, hz: number, end: number, bend: number
  }[] = []
  effect(cue, (color, hz, length, gain, shape = {}) => {
    const { delay: at = 0, attack = .004, end = hz, slide = length * .78 } = shape
    assert.ok(gain > 0 && gain < 1 && hz > 0 && end > 0, cue)
    assert.ok(at >= 0 && attack > 0 && attack < length && slide > 0 && slide <= length, cue)
    notes.push({ color, at, stop: at + length, attack, hz, end, bend: at + slide })
  })
  return notes.sort((a, b) => a.at - b.at)
}

test('the stamp lifts with a squeak after the desk thump', () => {
  const notes = record('ink')
  const hit = notes.find(n => n.color === 'skin')
  const lift = notes.find(n => n.color === 'reed')
  assert.ok(hit && hit.at === 0 && hit.attack < .01 && hit.end < hit.hz / 2)
  assert.ok(lift && lift.at >= hit.stop && lift.at < hit.stop + .06 && lift.end > lift.hz)
})

test('the receipt clicks twice before the paper folds back', () => {
  const notes = record('receipt')
  const clicks = notes.filter(n => n.color === 'wood')
  assert.equal(clicks.length, 2)
  const [first, second] = clicks
  assert.ok(first.at === 0 && first.stop < second.at && second.at < .09)
  const paper = notes.filter(n => n.color === 'noise')
  assert.deepEqual(paper.map(n => Math.sign(n.end - n.hz)), [1, -1, 1, -1])
  assert.ok(paper[2].at > second.stop && paper[3].at >= .28 && paper[3].stop < .55)
})

test('the bubble answers 有 in one dip and pops at full size', () => {
  const notes = record('bubbleReply')
  const [down, up] = notes.filter(n => n.color === 'vowel')
  assert.ok(down.end < down.hz && up.end > up.hz && down.end === up.hz)
  assert.ok(down.bend <= up.at && up.at < down.stop)
  // RollCall finishes inflating the bubble 310 ms into the line.
  const pop = notes.find(n => n.color === 'skin' && n.end > n.hz)
  assert.ok(pop && Math.abs(pop.at - .31) < .02 && Math.abs(pop.at - up.bend) < .02)
})

test('the yak breathes in, catches as its eyes shut, then trails off', () => {
  const notes = record('yakSnore')
  const [inhale, exhale] = notes.filter(n => n.color === 'vowel')
  const catchNote = notes.find(n => n.color === 'wood')
  assert.ok(inhale.at === 0 && inhale.attack > .1 && inhale.hz < 130)
  // The eyelids in post-yak close between .918 and 1.295 seconds.
  assert.ok(catchNote && Math.abs(catchNote.at - (1.295 - .918)) < .02 && catchNote.at < inhale.stop)
  assert.ok(exhale.at > catchNote.stop && exhale.end < exhale.hz && exhale.stop < .7)
})

test('the sneeze signals the jump immediately, then falls away before the towel', () => {
  const notes = record('sneeze')
  const [burst, tail] = notes.filter(n => n.color === 'noise')
  const [up, down] = notes.filter(n => n.color === 'vowel')
  assert.ok(burst.at === 0 && burst.attack <= .005 && burst.end > burst.hz)
  assert.ok(up.at === 0 && up.attack <= .015 && up.end > up.hz)
  assert.ok(tail.at >= .05 && tail.at < burst.stop && tail.end < tail.hz)
  assert.ok(down.at >= up.bend && down.at < up.stop && down.end < down.hz)
  assert.ok(notes.every(n => n.stop < .78))
})
