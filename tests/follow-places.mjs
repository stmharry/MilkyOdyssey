import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {withGame} from './harness.mjs'

// Village save. Each leg gives seconds, left stick X/Z, right stick X, button.
// The west trunk is at (-7.43,25.67). The alley runs along the tilted cottage
// wall between (-11,-8.9) and the well at (-4.3,-10.2).
// The river steps follow the terrain, with solid rails only on the bridge.
// Keep the egg's blank stare beside the laughing dog for the east trunk pass.
const routes=[
  ['tree',-2.8,25.67,0,[[.96,-1],[.47,0,-1],[.3,1,0,0,1],[.58,1],[.58,-1],[.37,-1,0,0,1],[.72,0,0,1]]],
  ['alley',-5.1,-6.4,.52,[[1.2,0,-1],[.34,1,0,0,1],[.62,0,1,-1],[.55,-1,0,1]]],
  ['well',-.9,-10.2,0,[[.52,-1],[.55,0,-1,1],[.55,1,0,1,1],[.73,-1,0,-1]]],
  ['cottage',4.6,-14.2,-.38,[[.59,0,-1],[.67,-1],[.43,0,-1,0,1],[.86,1,0,1],[.72,0,-1,-1]]],
  ['steps',0,14.2,0,[[.7,0,-1],[.4,-.65,-1,0,0],[.76,0,-1],[.42,0,-1,0,1],[1.05,.22,-1],[.48,1,0,-1]]],
  ['orbit',1.25,26,0,[[.9,1,0,1],[.45,-1,0,1,1],[.98,0,-1,-1],[.56,1,0,-1,1]]],
  ['east',4.8,25.41,Math.PI,[[.91,-1],[.6,0,-1,.6],[.38,1,0,-1,1],[.72,-1,0,-1]],'dog'],
]
const poses={
  '60Hz':{tree:[23,32,44,58,66,81,198],east:[55,72],orbit:[74,82,92],well:[156],alley:[54],steps:[215]},
  '30Hz':{orbit:[36]},
  mixed:{orbit:[36,37,38]},
}
const cadence={'60Hz':[1000/60],'30Hz':[1000/30],mixed:[8,24,42,11,35,80]}
const rows=[]
await withGame(async page=>{
  if(process.env.SHOTS)await page.exposeFunction('capturePose',async label=>{
    await page.screenshot({path:process.env.SHOTS+'/'+label+'.png',animations:'disabled'})
  })
  await page.evaluate(()=>{
    game.command('begin')
    const pad=window.pair={index:1,id:'Joy-Con (L/R) Extended Gamepad',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad]})
  })
  for(const [rate,intervals] of Object.entries(cadence))for(const route of routes){
    const frames=await page.evaluate(async({rate,shots,route:[name,x,z,yaw,legs,lead='frog'],intervals,fixed})=>{
      const g=game,{motor,party,camera,physics,display}=g,view=display.camera
      if(party.leadId!==lead)party.select('lead',lead)
      if(party.leadId!==lead||party.buddyId!=='egg'||g.here!==0)throw Error('Expected egg in village')
      const start={x,z}
      if(physics.resume(start)!==start)throw Error(name+' starts in a wall')
      motor.reset(start)
      camera.reset(yaw)
      party.place()
      const root=party.buddy.root,p=motor.position,b=root.position,last=b.clone()
      const log=[]
      // Drive the real input, fixed-step accumulator, chase camera and party
      // animation synchronously without queuing another RAF per sampled tick.
      const raf=window.requestAnimationFrame,sample=display.sample
      window.requestAnimationFrame=cb=>cb===g.tick?0:raf.call(window,cb)
      display.sample=()=>true
      // Draw just the requested one-based poses when saving phone captures.
      const draw=display.draw,mirror=g.world.mirror.render
      const selected=()=>shots?.includes(log.length+1)
      if(window.capturePose){
        display.draw=function(...args){if(selected())draw.apply(this,args)}
        g.world.mirror.render=function(...args){if(selected())mirror.apply(this,args)}
      }
      g.accumulator=0
      let elapsed=0,end=0
      try{
        for(const [duration,lx=0,lz=0,rx=0,button] of [...legs,[.4]]){
          pair.axes=[lx,lz,rx,0]
          pair.buttons.forEach((b,i)=>Object.assign(b,{pressed:i===button,value:+(i===button)}))
          end+=duration*1000
          while(elapsed<end-1e-6){
            const ms=intervals[log.length%intervals.length]
            elapsed+=ms
            g.last=1
            g.tick(1+ms)
            if(window.capturePose&&selected()){
              // The pending animation callback must not tick an extra frame
              // while Playwright waits for the GPU and the page composite.
              display.sample=sample
              await window.capturePose(name+'-'+rate+'-'+(log.length+1))
              display.sample=()=>true
            }
            if(g.ui.mode!=='playing'||g.input.labels?.name!=='Joy-Con')throw Error(name+' interrupted at '+elapsed)
            let mesh=false
            root.traverseVisible(o=>{if(o.isSkinnedMesh&&o.material.visible&&o.geometry.drawRange.count>0)mesh=true})
            const center=b.clone()
            const scale=root.scale.y
            center.y+=.8*scale
            const ndc=center.clone().project(view)
            const wall=physics.world.projectPoint(center,false,fixed)
            const clearance=center.distanceTo(wall.point)*(wall.isInside?-1:1)
            // Isolate intervening scenery from an embedded or unframed egg.
            // These fixed-collider rays are estimates, not pixel visibility.
            const origin=view.position
            const occluded=(side,up)=>{
              const dir=center.clone().sub(origin)
              dir.x+=side*Math.cos(camera.yaw)
              dir.z-=side*Math.sin(camera.yaw)
              dir.y+=up
              return !!physics.world.castRay({origin,dir},1,true,fixed)
            }
            const inFrame=v=>Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<=1
            const outside=!inFrame(ndc)
            const leadOutside=[.06,1].some(y=>!inFrame(p.clone().add({x:0,y,z:0}).project(view)))
            const blocked=!outside&&!wall.isInside&&occluded(0,0)
            const covered=blocked&&occluded(.48*scale,0)&&occluded(-.48*scale,0)&&occluded(0,.6*scale)&&occluded(0,-.54*scale)
            const focusWall=physics.world.projectPoint(camera.focus,true,fixed)
            const focusClear=camera.focus.distanceTo(focusWall.point)
            const hit=wall.collider.translation()
            const aim=p.clone()
            aim.y+=1
            const leadBlocked=!!physics.world.castRay({origin,dir:aim.sub(origin)},1,true,fixed)
            const tilt=Math.asin(camera.direction.y)
            log.push({leadBlocked,tilt,cam:origin.toArray(),q:view.quaternion.toArray(),scale,ms,t:elapsed,x:p.x,z:p.z,bx:b.x,bz:b.z,by:b.y,yaw:camera.yaw,
              gap:Math.hypot(p.x-b.x,p.z-b.z),speed:Math.hypot(b.x-last.x,b.z-last.z)*1000/ms,
              dy:Math.abs(b.y-last.y),roll:motor.roll,air:!motor.grounded,hidden:!root.visible||!mesh||root.parent!==display.scene,
              px:(ndc.x+1)*innerWidth/2,py:(1-ndc.y)*innerHeight/2,
              outside,leadOutside,focusClear,lens:camera.distance,clearance,wall:[hit.x,hit.z],blocked,covered})
            last.copy(b)
          }
        }
      }finally{
        window.requestAnimationFrame=raf
        display.draw=draw
        g.world.mirror.render=mirror
        display.sample=sample
      }
      return log
    },{rate,shots:poses[rate][route[0]],route,intervals,fixed:R.QueryFilterFlags.ONLY_FIXED})
    rows.push({name:route[0],rate,frames})
  }
},{viewport:{width:568,height:320},save:{schema:6,started:true,party:['frog','egg','dog'],partner:'egg',settings:{sound:false,quality:1,largeText:true},
  flags:['met','well','bellStart','mill','echo','boss0'],found:['boss0','monster0/0','monster0/1','monster0/2']}})

if(process.env.FOLLOW_LOG)writeFileSync(process.env.FOLLOW_LOG,JSON.stringify(rows,(_,v)=>typeof v==='number'?+v.toFixed(5):v))
const summary=rows.map(({name,rate,frames})=>{
  const count=fn=>frames.filter(fn).length
  const peak=(key,fn=Math.max)=>+fn(...frames.map(f=>f[key])).toFixed(3)
  return {name,rate,n:frames.length,hidden:count(f=>f.hidden),outside:count(f=>f.outside),lead:count(f=>f.leadOutside),
    leadBlocked:count(f=>f.leadBlocked),blocked:count(f=>f.blocked),covered:count(f=>f.covered),inside:count(f=>f.clearance<0),clear:peak('clearance',Math.min),
    min:peak('gap',Math.min),max:peak('gap'),speed:peak('speed'),dy:peak('dy'),roll:count(f=>f.roll>0),air:count(f=>f.air)}
})
console.table(summary)
for(const r of summary){
  const label=r.name+' '+r.rate
  assert.ok(r.roll,label+' did not dodge')
  if(r.name==='steps')assert.ok(r.air,label+' did not jump')
  assert.ok(r.min>.5&&r.max<3.5,label+' lost separation')
  assert.ok(r.dy<1,label+' changed elevation abruptly')
  assert.equal(r.hidden,0,label+' lost the egg mesh')
  assert.equal(r.lead,0,label+' lost the leader')
  assert.equal(r.outside,0,label+' lost the egg centre')
  assert.ok(r.speed<=18.1,label+' skipped')
  assert.equal(r.inside,0,label+' egg centre crossed a wall')
  assert.equal(r.leadBlocked,0,label+' scenery covered the leader')
  assert.equal(r.covered,0,label+' scenery covered all five egg samples')
  // The low boulder's collider grazes the shell on a long dodge frame.
  const allowed=r.name==='orbit'&&r.rate==='mixed'?3:0
  assert.ok(r.blocked<=allowed,label+' obstructed the egg centre')
}
// The forks are rendered above the trunk collider. A clear Rapier ray
// alone cannot catch a camera that rises through them during a side step.
for(const {name,rate,frames} of rows)if(name==='tree'||name==='east'){
  const approach=frames.filter(f=>f.t<=900)
  assert.ok(approach.every(f=>f.tilt<.9),name+' '+rate+' climbed into the canopy')
}
