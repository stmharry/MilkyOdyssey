import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Pacing, resolution } from '../src/engine/pacing.ts'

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
test('a slow GPU can shed two resolution steps and restore each before raising geometry detail',()=>{
  const p=new Pacing(true),run=trace(p)
  run(225,20)
  assert.equal(p.capped,true)
  assert.equal(p.quality,0)
  assert.equal(p.relief,2)
  const steps=[0,1,2].map(t=>resolution(844,390,3,p.quality,t))
  assert.deepEqual(steps,[{width:1154,height:533},{width:976,height:451},{width:819,height:378}])
  p.pause()
  run(1,.2)
  assert.equal(p.relief,2)
  run(290,60)
  assert.equal(p.capped,false)
  assert.equal(p.relief,2)
  run(625,60)
  assert.equal(p.relief,1)
  assert.equal(p.quality,0)
  run(540,60)
  assert.equal(p.relief,0)
  assert.equal(p.quality,0)
  run(590,60)
  assert.equal(p.quality,1)
  run(320,15)
  assert.equal(p.relief,2)
  p.select(0)
  assert.equal(p.relief,0)
  run(140,8)
  assert.equal(p.relief,0)
  assert.equal(p.capped,false)
})

test('a stable 30 Hz display and small screens keep the normal low-resolution buffer',()=>{
  const p=new Pacing(true),run=trace(p)
  run(640,30)
  assert.equal(p.quality,0)
  assert.equal(p.capped,true)
  assert.equal(p.relief,0)
  assert.deepEqual(resolution(568,320,1,0,2),resolution(568,320,1,0,0))
  for(const quality of [0,1,2])for(const relief of [0,1,2])for(const [x,y] of [[1,1],[400,800],[844,390],[2560,1440],[1024,64]]){
    const {width,height}=resolution(x,y,2.72,quality,relief)
    assert.ok(Math.abs(width*y-height*x)<=.5*(x+y))
    assert.ok(width>=1&&height>=1)
  }
})
