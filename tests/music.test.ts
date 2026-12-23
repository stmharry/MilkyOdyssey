import { strict as assert } from 'node:assert'
import test from 'node:test'
import { score, type Mood } from '../src/engine/sound/score.ts'
import type { Color, Shape } from '../src/engine/sound/synth.ts'

const lands = [0, 1, 2, 3, 4, 5, 6]
const moods: Mood[] = ['explore', 'story', 'battle', 'boss', 'fury', 'title', 'ending', 'home', 'night']

interface Event {
  at: number
  color: Color | 'noise'
  hz: number
  length: number
  gain: number
  shape: Shape
}

function record(region: number, mood: Mood, steps = 128) {
  const { eighth, play } = score(region, mood)
  const events: Event[] = []
  for (let at = 0; at < steps; at++) {
    play(at, (color, hz, length, gain, shape = {}) => {
      events.push({ at, color, hz, length, gain, shape })
    })
  }
  return { eighth, events }
}

const melody = (e: Event) => (e.color === 'reed' || e.color === 'bow') && e.shape.end !== undefined
const midi = (e: Event) => Math.round(69 + 12 * Math.log2((e.shape.end ?? e.hz) / 440))
const onset = (e: Event) => e.at

test('each landscape has a distinct rhythm and contour even without key, tempo or instruments', () => {
  const rhythms = new Set<string>()
  const contours = new Set<string>()
  const drums = new Set<string>()
  for (const region of lands) {
    const lead = record(region, 'explore').events.filter(melody)
    const phrase = lead.filter(e => e.at < 64)
    const answer = lead.filter(e => e.at >= 64)
    assert.ok(phrase.length >= 10 && answer.length >= 10)
    assert.notDeepEqual(phrase.map(onset), answer.map(e => e.at - 64))
    rhythms.add(phrase.map(onset).join())
    contours.add(phrase.map(e => midi(e) - midi(phrase[0])).join())
    drums.add(record(region, 'battle').events.filter(e => e.color === 'skin' && e.at < 16).map(onset).join())
  }
  assert.equal(rhythms.size, lands.length)
  assert.equal(contours.size, lands.length)
  assert.equal(drums.size, lands.length)
})

test('the clock skips a beat, the feast answers it, and the two voices settle on D and F sharp', () => {
  const clock = record(6, 'explore')
  const ending = record(6, 'ending')
  assert.equal(clock.eighth, .5)
  for (const { events } of [clock, ending]) {
    assert.deepEqual(events.filter(e => e.color === 'wood' && e.length < .15 && e.at < 8).map(onset), [0, 2, 4])
  }
  assert.ok(!clock.events.some(e => e.at === 6))
  assert.deepEqual(ending.events.filter(e => e.at === 6).map(midi), [59])
  assert.deepEqual(ending.events.filter(e => e.at >= 120).map(midi), [38, 62, 54])
  assert.ok(ending.events.every(e => e.gain <= .065))
  assert.deepEqual(ending, record(0, 'ending'))
})

test('title and home keep the village river call with different accompaniments', () => {
  const village = record(0, 'explore')
  const home = record(0, 'home')
  const title = record(0, 'title')
  for (const { events } of [title, village, home]) {
    assert.deepEqual(events.filter(melody).slice(0, 6).map(e => [e.at, midi(e)]),
      [[0, 62], [3, 64], [4, 71], [9, 69], [12, 66], [14, 64]])
  }
  assert.deepEqual(home, record(6, 'home'))
  assert.deepEqual(title, record(6, 'title'))
  assert.ok(title.events.filter(e => e.color === 'silk').length > village.events.filter(e => e.color === 'silk').length)
  assert.ok(home.events.some(e => e.at === 4 && e.color === 'bow' && midi(e) === 54))
})

test('story clears space for dialogue and phase two changes the counterpoint and pulse', () => {
  for (const region of lands) {
    const story = record(region, 'story')
    assert.ok(story.events.length < 44)
    assert.ok(story.events.every(e => e.gain <= .051 && (e.color === 'bow' || e.color === 'reed')))
    assert.equal(story.events.filter(e => e.at < 8).length, 1)

    const battle = record(region, 'battle')
    const boss = record(region, 'boss')
    const fury = record(region, 'fury')
    assert.ok(fury.eighth < boss.eighth && boss.eighth < battle.eighth)
    assert.ok(fury.events.length > boss.events.length)
    assert.notDeepEqual(fury.events.filter(melody).map(onset), boss.events.filter(melody).map(onset))
    for (const { events } of [battle, boss, fury]) {
      assert.ok(events.length >= 200 && events.length < 410)
      assert.ok(!events.some(e => e.color === 'skin' && e.at % 64 >= 60))
    }
  }
})

test('the lantern procession passes the call between the two banks, then rests', () => {
  const night = record(0, 'night')
  assert.equal(night.eighth, 30 / 64)
  assert.deepEqual(night, record(6, 'night'))
  assert.deepEqual(night.events.filter(melody).slice(0, 3).map(midi), [71, 69, 66])
  assert.ok(night.events.some(e => e.at === 6 && e.color === 'bow' && midi(e) === 59))
  assert.ok(night.events.some(e => e.at === 68 && e.color === 'bow' && midi(e) === 59))
  assert.ok(night.events.every(e => e.at < 125 && e.gain <= .065))
})

test('all loops restart deterministically and stay inside the music pool including queued tails', () => {
  for (const region of lands) for (const mood of moods) {
    const label = region + ' ' + mood
    const { eighth, events } = record(region, mood, 256)
    const first = events.filter(e => e.at < 128)
    const second = events.filter(e => e.at >= 128).map(e => ({ ...e, at: e.at - 128 }))
    assert.deepEqual(second, first, label)
    assert.ok(eighth >= .19 && eighth <= .5, label)
    assert.ok(first.length >= 24 && first.length <= 410, label)
    // Synth reserves voices as soon as Soundscape schedules them, up to
    // 170 ms before onset. Carry the old tails through the next downbeat.
    let pending: { stop: number, gain: number }[] = []
    const starts = new Uint8Array(256)
    for (const { at, color, hz, length, gain, shape } of events) {
      const { delay = 0, slide = 0, attack = 0, end = hz, pan = 0 } = shape
      assert.ok(hz >= 45 && hz <= 4000 && end >= 45 && end <= 4000, label)
      assert.ok(length >= .09 && length <= 4.5 && slide <= length && attack < length, label)
      assert.ok(Math.abs(pan) <= 1 && delay >= 0 && delay < eighth, label)
      assert.ok(gain > 0 && gain <= .2, label)
      if (color === 'bow' || color === 'reed') assert.ok(end >= 60 && end <= 1000, label)
      assert.ok(++starts[at] <= 8, label)
      const time = at * eighth
      pending = pending.filter(e => e.stop > time - .17)
      pending.push({ stop: time + delay + length, gain })
      assert.ok(pending.length <= 18, label + ' voices ' + pending.length)
      assert.ok(pending.reduce((sum, e) => sum + e.gain, 0) <= 1.45, label + ' stacked gains')
    }
  }
})
