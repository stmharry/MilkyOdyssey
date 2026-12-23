import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { region } from '../src/world/regions/region-3.ts'
import type { Site } from '../src/world/region.ts'
import type { Wall } from '../src/world/valley.ts'

const {land,points,arena}=region
const walls:Wall[]=[]
const city=region.decorate(land,walls)

function clearance(x:number,z:number){
  let distance=Infinity
  for(const w of walls){
    const u=x-w.x,v=z-w.z,a=w.yaw??0
    const dx=Math.abs(u*Math.cos(a)-v*Math.sin(a))-w.width/2
    const dz=Math.abs(u*Math.sin(a)+v*Math.cos(a))-w.depth/2
    distance=Math.min(distance,w.round?Math.hypot(u,v)-w.width/2:Math.hypot(Math.max(0,dx),Math.max(0,dz)))
  }
  return distance
}

function disk([x,z]:Site,r:number,check:(h:number)=>boolean){
  for(let i=-r;i<=r;i+=.5)for(let j=-r;j<=r;j+=.5){
    if(i*i+j*j<=r*r)assert.ok(check(land.ground(x+i,z+j)),`terrain at ${x+i}, ${z+j}`)
  }
}

test('all three pearl beds share an unobstructed diving basin',()=>{
  const sites=[points.deep1,points.deep2,points.deep3]
  const roots=city.map(p=>p.root)
  for(const root of roots)root.updateMatrixWorld()
  for(const [i,site] of sites.entries()){
    const [x,z]=site
    const depth=land.water-land.ground(x,z)
    assert.ok(depth>=4&&depth<=6)
    assert.ok(clearance(x,z)>2)
    disk(site,2,y=>y<=land.water-3)
    const ascent=new T.Raycaster(new T.Vector3(x,land.water-depth+.6,z),new T.Vector3(0,1,0))
    assert.equal(ascent.intersectObjects(roots).length,0)
    const [u,v]=sites[(i+1)%sites.length]
    const d=Math.hypot(u-x,v-z)
    assert.ok(d>=7&&d<=12)
    for(let j=0;j<=20;j++){
      const a=x+(u-x)*j/20,b=z+(v-z)*j/20
      assert.ok(land.ground(a,b)<=land.water-3)
      assert.ok(clearance(a,b)>1)
    }
  }
})

test('dry foundations, safe quay and an isolated beacon with a shallow western approach',()=>{
  const {x,z}=arena.center
  const foundations:[Site,number][]=[[points.back,5],[points.next,5],[points.breach,5],[[x,z,'沉宮'],10]]
  for(const [site,r] of foundations){
    const [u,v]=site,h=land.ground(u,v)
    assert.ok(h>land.water&&clearance(u,v)>r)
    disk(site,r,y=>y===h)
  }
  assert.equal(Math.hypot(points.seal[0]-x,points.seal[1]-z),8)
  assert.equal(arena.foes.filter(([,u,v])=>Math.hypot(u-x,v-z)<10).length,2)
  for(const [,u,v] of arena.foes)assert.ok(land.ground(u,v)>land.water&&clearance(u,v)>1)
  for(const [u,v] of [points.line,points.net,points.veil,points.bottle,points.lamp,...region.dew,...region.secrets,...arena.crates]){
    assert.ok(land.ground(u,v)>land.water&&clearance(u,v)>1)
  }
  assert.ok(land.ground(points.fish[0],points.fish[1])<land.water)
  const [u,v]=points.lamp
  for(let a=0;a<Math.PI*2;a+=.15)assert.ok(land.ground(u+4.4*Math.cos(a),v+4.4*Math.sin(a))<land.water)
  for(let i=0;i<=15;i+=.25){
    assert.ok(land.ground(u-i,v)>=land.water-.48&&clearance(u-i,v)>.6)
  }
})

test('the arrival frames the clock through the broken arches within the mobile scenery budget',()=>{
  let meshes=0,triangles=0
  const roots=city.map(p=>p.root)
  for(const p of city){
    p.update?.(23)
    p.root.updateMatrixWorld()
    p.root.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      meshes++
      triangles+=o.geometry.index.count/3
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
    })
  }
  assert.ok(meshes<=55&&triangles<=85000)
  const gate=region.landmark('portal').root
  const [u,v]=points.back
  gate.rotation.y=Math.PI
  gate.position.set(u,land.floor(u,v),v)
  gate.updateMatrixWorld()
  roots.push(gate)
  const {x,z}=land.spawn
  const eye=new T.Vector3(x,land.floor(x,z)+3,z+7.28)
  const dial=roots.find(o=>o.name==='潮汐盤')!
  const ray=new T.Raycaster(eye,dial.position.clone().sub(eye).normalize())
  const hit=ray.intersectObjects(roots)[0]
  assert.equal(hit.object.parent?.name,dial.name)
})
