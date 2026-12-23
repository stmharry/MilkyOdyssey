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
      const draw=d.draw,reflect=g.world.mirror.render
      // Simulate the entire walk with animation and world updates. Skip
      // submission outside the photographed frames to isolate script cost.
      d.draw=g.world.mirror.render=()=>{}
      while(window.traceFrame<frame){
        const i=++window.traceFrame
        g.input.z=i>=68&&i<315?-1:0
        if(i>=310)g.camera.orbit(-.0193,.001)
        if(i===209)g.input.tap('jump')
        const start=performance.now()
        g.simulate(dt)
        g.input.end()
        g.hints()
        if(i===frame){
          d.draw=draw
          g.world.mirror.render=reflect
        }
        g.draw(dt)
        const scriptMs=i===frame?undefined:+(performance.now()-start).toFixed(3)
        const projected=p.clone().project(d.camera)
        const vec=d.camera.position.toArray().map(k=>+k.toFixed(4))
        rows.push({i,eye:vec,feet:[+projected.x.toFixed(3),+projected.y.toFixed(3)],fov:+d.camera.fov.toFixed(3),z:+p.z.toFixed(3),scriptMs})
      }
      return rows
    },frame)
    trace.push(...rows)
    await page.screenshot({path:resolve(dir,'frame-'+frame+'.png'),animations:'disabled'})
  }
  const maxDelta=trace.reduce((v,p,i)=>i===0?v:Math.max(v,Math.hypot(...p.eye.map((k,j)=>k-trace[i-1].eye[j]))),0)
  console.log('First walk at fixed steps',trace[0],trace[67],trace.at(-1),'max camera step',maxDelta)
  const ms=trace.map(p=>p.scriptMs).filter(n=>n!==undefined).sort((a,b)=>a-b)
  console.log('Script update only, excluding rendering and input polling',ms.length,
    'median',ms[Math.floor(.5*ms.length)],'p95',ms[Math.ceil(.95*ms.length)-1],'ms')
  writeFileSync(resolve(dir,'trace.json'),JSON.stringify(trace))
  for(const item of trace){
    assert.ok(item.eye.every(Number.isFinite))
    assert.ok(item.feet.every(v=>Math.abs(v)<1.05),JSON.stringify(item))
  }
  assert.ok(trace.at(-1).z<2)
  assert.ok(maxDelta<.74,'unexpected camera jump')
},{viewport:{width:844,height:390}})
