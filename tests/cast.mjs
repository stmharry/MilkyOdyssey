import { withGame } from './harness.mjs'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'

// This dev-only camera study swaps in the actual models at the reachable
// opening spawn, with the same sky, lighting, shadow maps and chase lens.
// It does not change the game or imply that all roles have been unlocked.
const dir=resolve(process.env.SHOTS||'test-results/cast')
mkdirSync(dir,{recursive:true})
const lineup=[
  ['frog','egg','powder'],['dog','rooster','fish'],['little','sigma','bean'],
  ['cat','rabbit','mouse'],['trickster','veil','bottle'],['soy','tea','egg'],
]
const requested=process.argv.slice(2)
await withGame(async page=>{
  await page.evaluate(async()=>{
    const base=location.pathname
    const {actor}=await import(base+'tests/studio.ts')
    const {dropShadow}=await import(base+'src/art/mesh.ts')
    const g=game,d=g.display
    d.select(1)
    g.saveData.settings.reduced=true
    g.command('begin');g.camera.reset()
    g.elapsed=3.47;g.played=6;g.draw(.1)
    document.querySelector('#ui').style.visibility='hidden'
    g.hero.root.visible=false;g.shadow.visible=false
    g.village.egg.root.visible=false;g.dew.root.visible=false
    let last=[]
    window.take=(roles,pose)=>{
      const scene=d.scene
      for(const o of last)o.removeFromParent()
      last=[]
      for(const [index,id] of roles.entries()){
        const x=1.25+(index-1)*3.34,z=26
        if(g.motor.physics.resume({x,z}).x!==x)throw new Error('Obstructed viewpoint')
        const y=g.world.land.floor(x,z)
        const artist=actor(id),a=artist.root,s=dropShadow()
        last.push(a,s);scene.add(a,s)
        a.position.set(x,y,z);s.position.set(x,y+.041,z)
        const h=(dx,dz)=>g.world.land.floor(x+dx,z+dz)
        s.rotation.x=-Math.PI/2-Math.atan2(h(0,.135)-h(0,-.135),.27)
        s.rotation.y=-Math.atan2(h(.135,0)-h(-.135,0),.27)
        a.rotation.y=pose==='rear'?Math.PI:pose==='stride'?1.04:-.51
        for(let t=0;t<54;t++){
          const action=pose==='stride'?{speed:6}:pose==='rear'?{speed:4.5}:
            {stance:id==='frog'?'ponder':id==='powder'?'proud':'talk'}
          artist.animate(1/60,action)
        }
      }
      d.renderer.shadowMap.needsUpdate=true
      d.renderer.render(scene,d.camera)
      return d.renderer.getContext().getError()
    }
  })
  for(let i=0;i<lineup.length;i++){
    for(const view of ['face','stride','rear']){
      const name=(i+1)+'-'+view
      if(requested.length&&!requested.includes(name))continue
      const error=await page.evaluate(([actors,pose])=>window.take(actors,pose),[lineup[i],view])
      assert.equal(error,0)
      await page.screenshot({path:resolve(dir,name+'.png'),animations:'disabled'})
      console.log(name,lineup[i].join(' '))
    }
  }
},{viewport:{width:844,height:390}})
