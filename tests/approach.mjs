import { withGame } from './harness.mjs'
import { strict as assert } from 'node:assert'
import { mkdirSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const dir=resolve(process.env.SHOTS||'test-results/approach')
mkdirSync(dir,{recursive:true})
// Step a full camera and movement trace. Only rasterize selected instants.
// This tests motion and framing independently of a host's software rasterizer.
const views=[1,21,43,68,105,145,174,242,310,365]
await withGame(async page=>{
  await page.evaluate(()=>{
    const g=game
    g.display.select(1)
    g.command('begin')
    g.last=0
    window.traceFrame=0
  })
  const trace=[]
  for(const frame of views){
    const rows=await page.evaluate(frame=>{
      const g=game,d=g.display,p=g.motor.position
      const rows=[]
      const dt=1/60
      while(window.traceFrame<frame){
        const i=++window.traceFrame
        g.input.z=i>=68&&i<315?-1:0
        if(i>=310)g.camera.orbit(-.0193,.001)
        if(i===209)g.input.tap('jump')
        g.simulate(dt)
        g.input.end()
        g.hints()
        if(i===frame){
          g.draw(dt)
        }else{
          g.elapsed+=dt
          g.camera.follow(dt,g.motor,g.physics)
          g.effects.update(dt,d.camera)
        }
        const projected=p.clone().project(d.camera)
        const vec=d.camera.position.toArray().map(k=>+k.toFixed(4))
        rows.push({i,eye:vec,feet:[+projected.x.toFixed(3),+projected.y.toFixed(3)],fov:+d.camera.fov.toFixed(3),z:+p.z.toFixed(3)})
      }
      return rows
    },frame)
    trace.push(...rows)
    await page.screenshot({path:resolve(dir,'frame-'+frame+'.png'),animations:'disabled'})
  }
  const maxDelta=trace.reduce((v,p,i)=>i===0?v:Math.max(v,Math.hypot(...p.eye.map((k,j)=>k-trace[i-1].eye[j]))),0)
  console.log('First walk at fixed steps',trace[0],trace[67],trace.at(-1),'max camera step',maxDelta)
  writeFileSync(resolve(dir,'trace.json'),JSON.stringify(trace))
  for(const item of trace){
    assert.ok(item.eye.every(Number.isFinite))
    assert.ok(item.feet.every(v=>Math.abs(v)<1.05),JSON.stringify(item))
  }
  assert.ok(trace.at(-1).z<2)
  assert.ok(maxDelta<.74,'unexpected camera jump')
},{viewport:{width:844,height:390}})
