import test from 'node:test'
import { strict as assert } from 'node:assert'
import { fresh, migrate } from '../src/game/save.ts'

const letters=['nose0/2','nose0/0','nose0/1']
const old={...fresh(),started:true,flags:['met','rescued0'],found:letters,coins:133,bonds:{dog:98}}
test('a legacy interruption after the last urn pays just the missing completion reward once',()=>{
  const repaired=migrate(old)
  assert.ok(repaired.flags.includes('post'))
  assert.equal(repaired.coins,205)
  assert.equal(repaired.bonds.dog,100)
  assert.deepEqual(migrate(repaired),repaired)
  assert.deepEqual(repaired.found,letters)
  assert.deepEqual(old.flags,['met','rescued0'])
})
test('letters need three distinct known locations and a rescued tracker',()=>{
  for(const s of [ {...old,found:letters.slice(1)}, {...old,found:[...letters.slice(1),'nose0/3']},
    {...old,found:[...letters.slice(1),'nose0/1']}, {...old,flags:['met']},
    {...old,flags:[...old.flags,'post']} ]){
    const updated=migrate(s)
    assert.deepEqual(updated.flags,s.flags)
    assert.equal(updated.coins,133)
    if(updated.party.includes('dog'))assert.equal(updated.bonds.dog,98)
  }
})
