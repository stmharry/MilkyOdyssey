import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Each input comes from a fresh tests/voyage.mjs run with GAME_LOCALE set.
// Rasterization is unnecessary. Keep both the simulation and save writer.
const languages=['zh-TW','en','zh-CN']
const folders=process.argv.length>2?process.argv.slice(2):languages.map(lang=>resolve('test-results',lang))
assert.equal(folders.length,languages.length,'Pass the zh-TW, en and zh-CN checkpoint folders, in order.')
for(const part of [0,1,2,3,4,5,6,'home']){
  const copies=folders.map(dir=>{
    const file=resolve(dir,'after-'+part+'.json')
    const {updatedAt,lastIncome,at,...progress}=JSON.parse(readFileSync(file,'utf8'))
    assert.ok(Number.isFinite(updatedAt)&&Number.isFinite(lastIncome),file)
    return {progress,at}
  })
  const reference=copies[0]
  for(const [i,copy] of copies.entries()){
    const key=languages[i]+' after '+part
    assert.deepEqual(copy.progress,reference.progress,key)
    // Engines may differ in the last bit of trigonometric operations.
    assert.deepEqual(Object.keys(copy.at).sort(),['x','yaw','z'],key)
    for(const coord of ['x','yaw','z']){
      assert.ok(Math.abs(copy.at[coord]-reference.at[coord])<1e-8,key+' '+coord)
    }
  }
  const {party,coins,seconds}=reference.progress
  console.log('Matched',part,party.length,'members',coins,'Frog Coins',seconds,'simulation seconds')
}
