import assert from 'node:assert/strict'
import test from 'node:test'
import { padLabels, standardPad } from '../src/engine/prompts.ts'

test('paired Joy-Cons in Safari use the printed labels measured on macOS',()=>{
  assert.deepEqual(padLabels({id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard'}),{
    name:'Joy-Con',jump:'A',dodge:'B',attack:'X',skill:'Y',partner:'L',
    interact:'R',fusion:'ZL',strike:'ZR',map:'−',menu:'+',
  })
})
test('other standard Joy-Con pairs use positional legends, unknown pads keep existing labels',()=>{
  const p=padLabels({id:'Nintendo Switch Joy-Con (L/R)',mapping:'standard'})
  assert.deepEqual([p.jump,p.dodge,p.attack,p.skill],['B','A','Y','X'])
  assert.equal(padLabels({id:'Joy-Con (L)',mapping:''}),standardPad)
  assert.equal(padLabels({id:'Xbox Wireless Controller Extended Gamepad',mapping:'standard'}),standardPad)
})
