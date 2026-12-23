// Use the actor the game actually spawns after a party swap. Run on the
// real slope with the chase lens, then orbit and attack with the HUD intact.
// CHECKPOINTS should point at the output of tests/voyage.mjs.
import {withGame} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

const save=JSON.parse(readFileSync(resolve(process.env.CHECKPOINTS||'.','after-home.json'),'utf8'))
const request=process.argv.slice(2)
const roles=request.length?request:save.party
assert.equal(save.region,0)
assert.ok(save.party.length===17&&roles.every(id=>save.party.includes(id)))
save.gear=['','','']
save.settings.quality=1
save.settings.sound=false
save.settings.largeText=!!process.env.LARGE
const out=process.env.SHOTS
const checks=[]
const clean=process.env.CLEAN==='1', compact=process.env.COMPACT==='1'
if(out)mkdirSync(out,{recursive:true})
await withGame(async(page,shot)=>{
  await page.locator('.begin').tap()
  await page.evaluate(async({clean,compact})=>{
    const g=game,h=g.input,m=g.motor,c=g.camera
    await document.fonts.ready
    // Check the underlying actor on real slopes. Freeze the requested
    // index range before removing equipment so a distance transition
    // cannot switch back to indices that are absent from this study.
    if(clean){
      const {undress}=await import(location.pathname+'tests/studio.ts')
      document.querySelector('#ui').style.visibility='hidden'
      g.effects.root.visible=false
      g.trail.clear();g.trail.update=()=>{}
      window.baseCast=role=>{
        const actor=g.party.lead
        actor.detail?.(compact)
        actor.root.traverse(o=>{if(o.isSkinnedMesh)undress(role,o)})
        actor.detail=()=>{}
      }
    }
    // Sample both the motor and the animation clock at each step. The
    // expensive rendered frames are requested separately by the test.
    window.runFor=(frames,dx=0,dz=0,yaw=0,zoom=0)=>{
      for(let n=0;n<frames;n++){
        h.x=dx;h.z=dz
        c.orbit(-yaw/frames,0)
        c.zoom+=zoom/frames
        frameLogic(1)
        c.follow(1/60,m,g.physics)
        g.hero.root.position.copy(m.position)
        g.hero.root.rotation.y=m.facing
        g.hero.animate(1/60,{speed:m.speed,air:+!m.grounded,roll:m.roll,...g.fight.pose})
        g.party.animate(1/60)
      }
      h.x=h.z=0
      if(g.ui.mode!=='playing')throw Error(g.ui.mode)
    }
    window.checkLeader=()=>{
      const obj=g.hero.root
      obj.updateMatrixWorld(true)
      c.view.updateMatrixWorld()
      const meshes=[]
      obj.traverseVisible(o=>{if(o.isSkinnedMesh)meshes.push(o)})
      if(meshes.length!==1||g.hero!==g.party.lead||g.party.wardrobe?.visible)throw Error('Hidden, dressed or duplicate lead')
      const mesh=meshes[0],geo=mesh.geometry
      const point=obj.position.clone()
      let l=1,r=-1,t=-1,b=1
      const {start,count}=geo.drawRange
      for(const i of new Set(geo.index.array.subarray(start,start+count))){
        mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).project(c.view)
        l=Math.min(l,point.x);r=Math.max(r,point.x)
        t=Math.max(t,point.y);b=Math.min(b,point.y)
      }
      const box=[(1+l)*innerWidth/2,(1-t)*innerHeight/2,(1+r)*innerWidth/2,(1-b)*innerHeight/2].map(Math.round)
      return {role:g.saveData.lead,box,speed:+m.speed.toFixed(2),z:+m.position.z.toFixed(2),
        action:g.fight.active,grounded:m.grounded,distance:+c.distance.toFixed(2),name:obj.name,
        bones:mesh.skeleton.bones.length,triangles:Math.min(geo.index.count,count)/3}
    }
    runFor(54)
  },{clean,compact})
  for(const role of roles){
    const frames=[]
    const capture=async label=>{
      const id=role+'-'+label
      await shot(id,1/60)
      const info=await page.evaluate(()=>checkLeader())
      frames.push({label,...info})
      const [left,top,right,bottom]=info.box
      assert.equal(info.role,role)
      assert.ok(left>0&&right<844&&top>0&&bottom<390&&bottom-top>=42,id+' '+JSON.stringify(info))
    }
    await page.evaluate(role=>{
      const g=game
      g.fight.clear()
      g.camera.reset(0)
      g.camera.zoom=7.36
      g.motor.reset(g.world.land.spawn)
      g.party.select('lead',role)
      window.baseCast?.(role)
      if(role!=='egg')g.party.select('partner','egg')
      else g.party.select('partner','frog')
      g.party.reset()
      runFor(64)
      runFor(33,0,-1)
    },role)
    await capture('chase')
    assert.ok(frames[0].speed>4.5&&frames[0].z<24,role+' did not run')
    await page.evaluate(()=>{runFor(42,0,0,Math.PI-.385,-2.84);runFor(36)})
    await capture('orbit')
    await page.evaluate(()=>{
      runFor(24,0,0,-.54,.73)
      game.input.tap('attack')
      runFor(10)
    })
    await capture('action')
    assert.ok(frames[2].action,role+' did not strike')
    await page.evaluate(()=>runFor(49))
    console.log(role,frames.map(s=>s.box.join(' ')).join(' / '))
    checks.push(...frames)
  }
  if(out)writeFileSync(resolve(out,'chase.json'),JSON.stringify(checks,null,2))
},{save,viewport:{width:844,height:390}})
