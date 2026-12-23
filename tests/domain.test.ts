import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { disposeTree } from '../src/art/mesh.ts'
import { region } from '../src/world/regions/region-6.ts'
import type { Wall } from '../src/world/valley.ts'

const {land,points,arena}=region

test('the clocks, portals, reunion and boss plaza have level, dry foundations',()=>{
  const {x,z}=arena.center
  assert.equal(Math.hypot(points.seal[0]-x,points.seal[1]-z),8)
  assert.equal(arena.foes.filter(([,a,b])=>Math.hypot(a-x,b-z)<arena.radius+1).length,2)
  const [fx,fz]=points.feast
  // Pacing room plus the aggro radius must stay outside the flower court.
  for(const [,x,z] of arena.foes)assert.ok(Math.hypot(x-fx,z-fz)>6.8+8.35+1.65)
  function disk(x:number,z:number,r:number){
    const y=land.ground(x,z)
    assert.ok(y>land.water)
    for(let i=0;i<48;i++){
      const a=Math.PI*i/24
      for(let d=0;d<=r;d+=.5)
        assert.ok(Math.abs(land.ground(x+d*Math.cos(a),z+d*Math.sin(a))-y)<1e-6)
    }
  }
  disk(x,z,10)
  for(const [a,b] of [points.back,points.next,points.feast,points.sigma])disk(a,b,5)
  const [u,v]=points.first,[p,q]=points.second
  const distance=Math.hypot(p-u,q-v)
  assert.ok(distance>=9&&distance<=13)
  for(let i=0;i<=20;i++){
    const a=u+(p-u)*i/20,b=v+(q-v)*i/20
    disk(a,b,2)
    assert.equal(land.floor(a,b),land.floor(u,v))
  }
})

test('the road centres, pickups and camera stages stay clear of domain scenery',()=>{
  const walls:Wall[]=[]
  const props=region.decorate(land,walls)
  function clear(x:number,z:number,pad:number){
    assert.ok(Math.hypot(x,z)<land.limit&&land.ground(x,z)>land.water,`dry land at ${x}, ${z}`)
    for(const w of walls){
      assert.ok(Math.hypot(x-w.x,z-w.z)>pad+w.width/2,`blocked at ${x}, ${z} by ${w.x}, ${w.z}`)
    }
  }
  for(const [x,z,u,v] of land.roads){
    for(let i=0;i<=60;i++)clear(x+(u-x)*i/60,z+(v-z)*i/60,1.5)
  }
  for(const [x,z] of [...region.dew,...region.secrets,...arena.crates])clear(x,z,1.25)
  for(const [,x,z] of arena.foes)clear(x,z,1.5)
  for(const [x,z] of [points.feast,points.sigma]){
    clear(x,z,5.5)
    clear(x,z+6,1.5)
  }
  for(const prop of props)disposeTree(prop.root)
})

test('a fresh domain has independent animated meshes within the mobile geometry budget',()=>{
  const a=region.decorate(land,[]),b=region.decorate(land,[])
  let calls=0,triangles=0,changed=0
  const untouched=new Map<T.Object3D,T.Matrix4>()
  for(const {root} of b){
    root.updateMatrixWorld()
    root.traverse(o=>untouched.set(o,o.matrixWorld.clone()))
  }
  for(const {root,update} of a){
    root.updateMatrixWorld()
    const before=new Map<T.Object3D,T.Matrix4>()
    root.traverse(o=>{
      assert.ok(!untouched.has(o))
      before.set(o,o.matrixWorld.clone())
      if(!(o instanceof T.Mesh))return
      calls++
      const g=o.geometry
      triangles+=(g.index?.count??g.attributes.position.count)/3
      assert.ok(Number.isFinite(g.boundingSphere.radius))
    })
    update?.(12)
    root.updateMatrixWorld()
    root.traverse(o=>{
      if(!o.matrixWorld.equals(before.get(o)!))changed++
    })
  }
  assert.ok(changed>0)
  assert.ok(calls<=55 && triangles<=85000,`${calls} meshes, ${triangles} triangles`)
  for(const {root} of b){
    root.updateMatrixWorld()
    root.traverse(o=>assert.ok(o.matrixWorld.equals(untouched.get(o)!)))
  }
  for(const prop of [...a,...b])disposeTree(prop.root)
})
