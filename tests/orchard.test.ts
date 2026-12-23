import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { disposeTree } from '../src/art/mesh.ts'
import { distance } from '../src/engine/math.ts'
import { groundDetails } from '../src/world/meadow.ts'
import { GroundContacts } from '../src/world/pigment.ts'
import { at } from '../src/world/region.ts'
import { region } from '../src/world/regions/region-5.ts'
import type { Wall } from '../src/world/valley.ts'

const {land,arena,points,dew,secrets}=region

test('the caldera, gates and mirror pools have room for their encounters',()=>{
  for(const [origin,radius] of [[arena.center,10],[at(points.next),5],[at(points.back),5]] as const){
    const y=land.ground(origin.x,origin.z)
    assert.ok(y>land.water)
    for(let i=0;i<32;i++)for(let d=1;d<=radius;d++){
      assert.equal(land.ground(origin.x+d*Math.cos(i),origin.z+d*Math.sin(i)),y)
    }
  }
  assert.equal(distance(at(points.seal),arena.center),8)
  assert.equal(arena.foes.filter(([,x,z])=>distance({x,z},arena.center)<arena.radius).length,2)
  for(const key of ['real','fake']){
    const [x,z]=points[key]
    assert.ok(land.ground(x,z)<land.water)
  }
  const separation=distance(at(points.real),at(points.fake))
  assert.ok(separation>=10&&separation<=16)
  assert.ok(arena.foes.some(([kind,x,z])=>{
    const d=distance({x,z},at(points.lure))
    return (kind==='scout'||kind==='brute')&&d>=4&&d<=6
  }))
})

test('orchard batches are finite, independently disposable and clear of paths',()=>{
  const walls:Wall[]=[],again:Wall[]=[]
  const props=region.decorate(land,walls),copy=region.decorate(land,again)
  assert.deepEqual(walls,again)
  let calls=0,triangles=0
  for(const [i,p] of props.entries()){
    assert.notEqual(p.root,copy[i].root)
    p.update?.(1.5)
    p.root.traverse(node=>{
      if(!(node instanceof T.Mesh))return
      const geo=node.geometry as T.BufferGeometry
      for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite))
      calls++
      triangles+=geo.index!.count/3
    })
    disposeTree(p.root)
    disposeTree(copy[i].root)
  }
  assert.ok(calls<=55&&triangles<=85000,JSON.stringify({calls,triangles}))
  const obstacles=walls.filter(w=>w.y-w.height/2<land.floor(w.x,w.z)+2)
  function clear(x:number,z:number,r:number){
    for(const w of obstacles){
      const d=w.round?distance({x,z},w)-w.width/2:Math.hypot(
        Math.max(0,Math.abs(w.x-x)-w.width/2),Math.max(0,Math.abs(w.z-z)-w.depth/2))
      if(d<r)assert.fail(JSON.stringify({x,z,r,w}))
    }
  }
  clear(arena.center.x,arena.center.z,11)
  clear(points.lure[0],points.lure[1],5)
  for(const [x,z] of [...Object.values(points),...dew,...secrets,...arena.crates])clear(x,z,1.4)
  for(const [,x,z] of arena.foes)clear(x,z,1.4)
  for(const [x,z,u,v] of land.roads){
    for(let i=0;i<=24;i++)clear(x+(u-x)*i/24,z+(v-z)*i/24,.85)
  }
})

test('the return path from the dew to the kettle excludes random boulders',()=>{
  const walls:Wall[]=[],contacts=new GroundContacts()
  const rocks=groundDetails(land,region.climate,walls,contacts)
  const trail=[[-26,1],[-21,5],[-17,11],[-10,14],[-7,17],[-8,19]]
  try{
    for(let j=1;j<trail.length;j++){
      for(let i=0;i<=20;i++){
        const [x,z]=trail[j-1].map((v,k)=>v+(trail[j][k]-v)*i/20)
        for(const w of walls)assert.ok(distance({x,z},w)>w.width*.5+.72,JSON.stringify({x,z,w}))
      }
    }
  }finally{disposeTree(rocks);contacts.map.dispose()}
})
