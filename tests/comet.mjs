import {withGame} from './harness.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Reprise the village bell with a full health bar. Input, physics and
// animation advance together, independent of the renderer's wall time.
// CAST=1 repeats with all 17 leaders. CLEAN=1 isolates their poses.
const e=process.env
const tiny=!!e.TINY,desktop=!!e.DESKTOP,clean=!!e.CLEAN
const roster=['frog','egg','dog','powder','rooster','fish','sigma','trickster','veil','mouse','little','bean','cat','rabbit','soy','tea','bottle']
const choices=e.CAST?roster:(e.ROLE||'frog').split(' ')
const flags=['met','bellStart','well','mill','echo','boss0','rescued0','chapter0']
const found=['monster0/0','monster0/1','monster0/2','boss0']
const settings={sound:false,quality:1,reduced:!!e.REDUCED,rightStick:tiny,largeActions:tiny}
const save={schema:6,started:true,flags,found,coins:250,settings,lead:'frog',party:roster,partner:'egg'}
if(e.WEAPON)Object.assign(save,{inventory:[e.WEAPON],gear:[e.WEAPON,'','']})
const viewport=tiny?{width:568,height:320}:{width:844,height:390}
const capture=e.SHOTS, report=[]
if(capture)mkdirSync(capture,{recursive:true})
await withGame(async page=>{
  await page.evaluate(async({clean,compact})=>{
    const g=game, f=g.fight
    const {undress}=await import(location.pathname+'tests/studio.ts')
    g.command('begin')
    const render=g.display.draw.bind(g.display)
    const water=g.world.mirror.render.bind(g.world.mirror)
    const play=g.audio.play.bind(g.audio)
    const cues=[]
    let draw=false,frame=0
    g.display.draw=(...a)=>{
      if(!draw)return
      if(clean){
        g.party.buddy.root.visible=g.party.shadow.visible=false
        g.effects.root.visible=g.trail.root.visible=false
      }
      render(...a)
    }
    g.world.mirror.render=(...a)=>{if(draw)water(...a)}
    g.audio.play=(cue,...a)=>{cues.push(cue);play(cue,...a)}
    if(clean)document.querySelector('#ui').style.visibility='hidden'
    const closest=mark=>{
      let nearest=Infinity
      const local=mark.clone()
      const v=mark.clone()
      g.hero.root.updateMatrixWorld(true)
      g.hero.root.traverseVisible(m=>{
        if(!m.isSkinnedMesh)return
        const {index,drawRange}=m.geometry
        const stop=drawRange.start+drawRange.count
        const used=new Set(index.array.subarray(drawRange.start,stop))
        for(const i of used){
          m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld)
          if(v.distanceToSquared(mark)<nearest){
            nearest=v.distanceToSquared(mark)
            local.copy(v)
          }
        }
      })
      return {gap:Math.sqrt(nearest),delta:local.sub(mark).toArray().map(v=>+v.toFixed(3))}
    }
    const steps=[]
    window.progressTo=(n,visible)=>{
      const b=f.boss
      while(frame<n){
        frame++
        draw=visible&&frame===n
        g.simulate(1/60);g.input.end();g.draw(1/60)
        const c=g.display.camera, p=g.motor.position
        const screen=(o,y)=>o.clone().setY(o.y+y).project(c).toArray().slice(0,2)
        const palm=g.hero.root.getObjectByName('palm.1')
        const mark=f.pose.contact
        steps.push({frame,active:f.active||'',beat:f.progress,stop:f.stopped,health:b.health,state:b.state,
          yaw:g.camera.yaw,position:c.position.toArray(),fov:c.fov,
          player:screen(p,.92),feet:screen(p,0),crown:screen(p,1.96),mark:mark?.clone().project(c).toArray().slice(0,2),
          post:screen(b.position,b.top*.47),top:screen(b.position,b.top),
          nearest:frame===27&&mark?closest(mark):undefined,
          range:b.position.distanceTo(p),gap:palm&&mark?palm.getWorldPosition(p.clone()).distanceTo(mark):undefined})
      }
      return steps.at(-1)
    }
    window.combatLog=()=>({steps:steps.filter(f=>f.frame>=0),cues})
    window.enter=({d,yaw,lock,windowSize,role,visible})=>{
      f.clear()
      g.party.select('lead',role)
      g.party.select('partner',role==='egg'?'frog':'egg')
      if(clean){
        const hero=g.hero
        hero.detail?.(compact)
        hero.root.traverse(o=>{if(o.isSkinnedMesh)undress(role,o)})
        hero.detail=()=>{}
      }
      g.motor.reset({x:-17,z:-24.6})
      f.invite(true);g.director.skip()
      if(!f.boss||g.ui.mode!=='playing'||role!==g.party.leadId)throw Error('Wrong challenger '+g.party.leadId)
      const b=f.boss,{x,z}=b.home
      g.motor.reset({x,z:z+d})
      b.position.copy(b.home)
      b.yaw=0
      b.interrupt(windowSize+30/60)
      f.lock=lock?b:undefined
      g.camera.reset(yaw);g.party.reset()
      g.elapsed=3.74
      frame=-30
      steps.length=cues.length=0
      progressTo(0,visible)
      return f.canFinish
    }
  },{clean,compact:!!e.COMPACT})
  const standard=[[1,'start'],[10,'sink'],[17,'coil'],[22,'turn'],[25,'drive'],[27,'contact'],[33,'hold'],[39,'fall'],[46,'release'],[56,'reset'],[72,'end']]
  for(const role of choices){
    const canFinish=await page.evaluate(args=>enter(args),
      {d:Number(e.RANGE||4.31),yaw:Number(e.YAW||0),lock:!e.FREE,windowSize:Number(e.LATE||1.72),role,visible:!!capture&&!e.TAKES})
    assert.ok(canFinish)
    if(capture&&!e.TAKES)await page.screenshot({path:resolve(capture,(choices.length>1?role+'-':'')+'opening.png'),animations:'disabled'})
    if(clean)await page.evaluate(()=>game.input.tap('attack'))
    else if(desktop)await page.keyboard.press('KeyJ')
    else await page.locator('[data-action=attack]').tap()
    for(const [frame,name] of standard){
      const show=!!capture&&(!e.TAKES||e.TAKES.split(' ').includes(name))
      const a=await page.evaluate(([frame,show])=>progressTo(frame,show),[frame,show])
      if(show)await page.screenshot({path:resolve(capture,(choices.length>1?role+'-':'')+name+'.png'),animations:'disabled'})
      if(frame===1)assert.equal(a.active,'finish')
    }
    const {steps,cues}=await page.evaluate(()=>combatLog())
    const hit=steps.find(f=>f.health<steps[0].health)
    assert.equal(hit?.frame,27)
    assert.ok(!steps.at(-1).active)
    if(!e.BASELINE){
      assert.ok(steps.slice(0,27).every(f=>f.state==='exposed'),role)
      assert.equal(hit.state,'recover')
      assert.equal(steps[0].health-hit.health,60)
      assert.equal(steps.at(-1).health,hit.health)
      assert.deepEqual(cues.filter(c=>['drawStar','starfall'].includes(c)),['drawStar','starfall'])
      assert.ok(hit.mark.every(v=>Math.abs(v)<.89))
      assert.ok(hit.gap===undefined||hit.gap<.34,role+' '+hit.gap)
      if(clean)assert.ok(hit.nearest.gap<.16,role+' gap '+hit.nearest.gap)
      const facing=steps[0].yaw
      assert.ok(steps.every(a=>Math.abs(a.yaw-facing)<.001))
      assert.ok(Math.abs(steps.at(-1).fov-51)<.04)
      if(!e.FREE&&!e.REDUCED){
        assert.ok(Math.abs(hit.player[0]-hit.post[0])>.39,role+' '+hit.range)
        assert.ok(Math.abs(steps.at(-1).player[0])<.01)
      }
      if(e.REDUCED)assert.ok(steps.every(f=>Math.abs(f.player[0])<.01))
    }
    report.push({role,hit,cues})
    console.log(role,hit.state,hit.range.toFixed(3),Math.abs(hit.player[0]-hit.post[0]).toFixed(3),hit.nearest?.gap.toFixed(3),hit.nearest?.delta)
  }
  if(capture)writeFileSync(resolve(capture,'markers.json'),JSON.stringify(report,null,2))
},{touch:!desktop,viewport,save})
