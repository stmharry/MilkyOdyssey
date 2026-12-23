import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Pacing } from '../src/engine/pacing.ts'

function trace(pacer:Pacing){
  let t=0
  pacer.sample(t)
  return (frames:number,rate:number)=>{
    let count=0
    for(let j=0;j<frames;j++){
      t+=1000/rate
      if(pacer.sample(t))count++
    }
    return count
  }
}
test('a measured viewport can step down under pressure, cap and later recover',()=>{
  const p=new Pacing(true),run=trace(p)
  assert.equal(p.quality,1)
  run(15,60)
  run(1,3)
  run(4,60)
  assert.equal(p.quality,1)
  run(167,27)
  assert.equal(p.quality,0)
  assert.equal(p.capped,true)
  assert.equal(run(120,60),60)
  run(200,60)
  assert.equal(p.capped,false)
  run(680,60)
  assert.equal(p.quality,1)
  const stats=p.report()
  assert.equal(stats.count,120)
  assert.ok(Math.abs(stats.fps-60)<.01&&Math.abs(stats.p95-1000/60)<.02)
})
test('manual quality stays fixed and a paused interval is excluded',()=>{
  const p=new Pacing(false)
  p.select(1)
  const run=trace(p)
  assert.equal(run(33,12),33)
  p.pause()
  run(1,.01)
  assert.equal(p.report().count,33)
  assert.equal(p.report().above34,33)
  assert.ok(Math.abs(p.report().fps-12)<.01)
  assert.equal(p.quality,1)
  p.select(-1)
  assert.equal(p.report().count,0)
  assert.equal(p.quality,2)
})
test('fallback preserves fractional deadlines on non-divisible displays',()=>{
  for(const rate of [24,30,48,60,72,75,90,120,144]){
    const p=new Pacing(true),run=trace(p)
    p.capped=true
    assert.equal(run(2*rate,rate),2*Math.min(rate,30),String(rate))
  }
})
