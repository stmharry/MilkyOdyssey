import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Mesh } from 'three'
import { disposeTree } from '../src/art/mesh.ts'
import { region } from '../src/world/regions/region-1.ts'
import type { Wall } from '../src/world/valley.ts'

const {land,arena,points}=region
test('the forest glide crosses open water and has a dry return via the ford',()=>{
  const [x,z]=points.brink,[u,v]=points.drift
  const length=Math.hypot(x-u,z-v)
  assert.ok(length>=9&&length<=12)
  assert.ok(Math.abs(land.floor(x,z)-land.floor(u,v)-3)<.001)
  assert.ok(land.ground((x+u)/2,(z+v)/2)<land.water)
  for(const [a,b,c,d] of land.roads){
    for(let i=0;i<=64;i++){
      const t=i/64
      assert.ok(land.floor(a+(c-a)*t,b+(d-b)*t)>land.water+.035,`wet trail near ${a}, ${b}`)
    }
  }
})

test('forest foundations stay level and the snare scout can reach the lure',()=>{
  const {x,z}=arena.center
  for(const [u,v,r] of [[x,z,10],[points.back[0],points.back[1],5],[points.next[0],points.next[1],5]]){
    const y=land.ground(u,v)
    assert.ok(y>land.water)
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r)
      assert.equal(land.ground(u+i,v+j),y)
  }
  assert.equal(Math.hypot(points.seal[0]-x,points.seal[1]-z),8)
  assert.equal(arena.foes.filter(([,a,b])=>Math.hypot(a-x,b-z)<10).length,2)
  const [a,b]=points.snare
  assert.ok(arena.foes.some(([kind,u,v])=>kind==='scout'&&Math.abs(Math.hypot(u-a,v-b)-5)<=1))
})

test('mist forest scenery leaves the roads, arena and quest markers clear within the mobile budget',()=>{
  const walls:Wall[]=[]
  const props=region.decorate(land,walls)
  function clear(x:number,z:number,r:number){
    const y=land.floor(x,z)
    for(const w of walls){
      if(w.y-w.height/2>y+2)continue
      const size=w.round?w.width:Math.hypot(w.width,w.depth)
      assert.ok(Math.hypot(x-w.x,z-w.z)>size/2+r,`wall near ${x}, ${z}`)
    }
  }
  clear(arena.center.x,arena.center.z,10.5)
  clear(points.snare[0],points.snare[1],6)
  clear(points.mimic[0],points.mimic[1],5)
  for(const [x,z] of [...Object.values(points),...region.secrets,...region.dew,...arena.crates])clear(x,z,1.25)
  for(const [x,z,u,v] of land.roads)for(let i=0;i<=32;i++)clear(x+(u-x)*i/32,z+(v-z)*i/32,1)
  let draws=0,triangles=0
  for(const prop of props){
    prop.update?.(3)
    prop.root.updateMatrixWorld(true)
    prop.root.traverse(node=>{
      if(!(node instanceof Mesh))return
      const g=node.geometry
      assert.ok(node.matrixWorld.elements.every(Number.isFinite))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      triangles+=(g.index?.count??g.attributes.position.count)/3
      draws++
    })
    disposeTree(prop.root)
  }
  assert.ok(draws<=55&&triangles<=85000,`${draws} draws and ${triangles} triangles`)
})
