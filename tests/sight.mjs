import * as T from 'three'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Chase } from '../src/engine/camera.ts'
import { initPhysics, Collision, Motor } from '../src/engine/physics.ts'
import { village, lotWalls } from '../src/world/valley.ts'
import { structure } from '../src/art/village.ts'

// Walking colliders intentionally differ from the eaves. Check the actual
// rendered foreground geometry during a continuous right-thumb turn.
await initPhysics()
const p=new Collision(village,village.lots.flatMap(lotWalls))
const motor=new Motor(p,()=>{})
const camera=new Chase(new T.PerspectiveCamera(51,844/390))
const ray=new T.Raycaster(),above=new T.Vector3(),delta=new T.Vector3()
const props=village.lots.map((l,i)=>{
  const item=structure(l.type,l.roof,village.seed+i)
  item.root.position.set(l.x,l.base,l.z)
  item.root.rotation.y=l.yaw
  item.root.updateMatrixWorld(true)
  if(l.type==='well')camera.lookPast(item.root,3.82,1.46)
  if(l.type==='stall')camera.lookPast(item.root,3.66,1.62)
  return item
})
const report=[]
const rate=process.env.RATE==='30'?30:60
try {
  for(const [name,x,z,start] of [
    ['overlook',1.25,26,0],['bridge',-.32,3.45,.4],['lane',-11.94,-12.47,.14],
    ['market',-4.92,-12.75,.18],['courtyard',1.52,-11.35,-.39],['mill',5.14,-11.57,0],
    ['shrine',-29.5,-19.2,-2.06],
  ]){
    const mark={x,z}
    assert.equal(p.resume(mark),mark)
    motor.reset(mark)
    for(const sign of [1,-1]){
      camera.reset(start)
      const eye=camera.view.position,last=eye.clone()
      let longest=0, consecutive=0, peak=0, inverted=0
      const hits=[]
      for(let j=0;j<=4*rate;j++){
        if(j)camera.orbit(-sign*Math.PI/(2*rate),0)
        camera.follow(1/rate,motor,p,undefined,true)
        if(j)peak=Math.max(peak,eye.distanceTo(last))
        last.copy(eye)
        camera.view.getWorldDirection(delta)
        if(delta.x*Math.sin(camera.yaw)+delta.z*Math.cos(camera.yaw)>0)inverted++
        if(j%(rate/15))continue
        const near=[]
        for(const item of props){
          const d=item.root.position.distanceTo(eye)
          if(d>21)continue
          item.detail?.(d,1)
          item.root.traverseVisible(o=>{if(o.isMesh)near.push(o)})
        }
        above.copy(motor.position)
        above.y+=1.14
        delta.subVectors(above,eye)
        ray.far=delta.length()-.09
        ray.near=.089
        ray.set(eye,delta.normalize())
        const hit=ray.intersectObjects(near,false)[0]
        if(hit){
          const object=hit.object
          hits.push([j,object.parent?.name||object.name,+hit.distance.toFixed(2)])
          longest=Math.max(longest,++consecutive)
        }else consecutive=0
      }
      report.push({name,sign,inverted,peak:+peak.toFixed(3),longest,hits})
      console.log(name,sign,'inversions',inverted,'peak step',peak.toFixed(3),'blocked',hits.length,'of 61','longest',longest,'sample',hits.slice(0,2))
    }
  }
  const dir=resolve(process.env.SHOTS||'test-results/orbit')
  mkdirSync(dir,{recursive:true})
  writeFileSync(resolve(dir,'sight.json'),JSON.stringify(report,null,2))
  for(const r of report){
    assert.equal(r.inverted,0,r.name)
    assert.equal(r.hits.length,0,r.name+' line of sight')
    assert.ok(r.peak*rate<45.6,r.name+' camera step '+r.peak)
  }
}finally{p.dispose()}
