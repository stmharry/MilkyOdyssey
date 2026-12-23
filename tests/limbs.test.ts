import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { MeshBuilder, type Point } from '../src/art/mesh.ts'
import { random, TAU } from '../src/engine/math.ts'
import { bough, broadleafTrunk } from '../src/world/limbs.ts'
import { village } from '../src/world/valley.ts'

const bark=0x614231
const x=-8.73,z=-4.53,y=village.ground(x,z),width=6.83*.035
const stem:Point[]=[
  [x,y,z],[x-.13,y+.88,z+.05],[x+.05,y+1.5,z+.38],
  [x+.2,y+2.24,z+.27],[x+.06,y+2.97,z-.14],[x+.50,y+3.72,z-.22],
]

function checkSkin(g:T.BufferGeometry,ids:number[]){
  const point=(i:number)=>new T.Vector3().fromBufferAttribute(g.attributes.position,i)
  const normal=(i:number)=>new T.Vector3().fromBufferAttribute(g.attributes.normal,i)
  const edges=new Set<string>()
  for(let i=0;i<ids.length;i+=3){
    const [a,b,c]=ids.slice(i,i+3)
    const face=point(b).sub(point(a)).cross(point(c).sub(point(a)))
    assert.ok(face.lengthSq()>1e-12)
    assert.ok(face.dot(normal(a).add(normal(b)).add(normal(c)))>0)
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      assert.ok(!edges.has(u+','+v))
      edges.add(u+','+v)
    }
  }
  for(const edge of edges)assert.ok(edges.has(edge.split(',').reverse().join(',')))
}

// From inside an outward-facing shell this ray has one more exit than entry.
function encloses(g:T.BufferGeometry,ids:number[],point:Point){
  const ray=new T.Ray(new T.Vector3(...point),new T.Vector3(.73,.19,.58).normalize())
  const p=g.attributes.position,v=(i:number)=>new T.Vector3().fromBufferAttribute(p,i)
  let exits=0
  for(let i=0;i<ids.length;i+=3){
    const a=v(ids[i]),b=v(ids[i+1]),c=v(ids[i+2])
    if(ray.intersectTriangle(a,c,b,true,new T.Vector3()))exits++
    if(ray.intersectTriangle(a,b,c,true,new T.Vector3()))exits--
  }
  assert.equal(exits,1)
}

test('the root rim is buried on the cottage bank and keeps the grove random stream aligned',()=>{
  const mesh=new MeshBuilder(),far:number[]=[],r=random(7535)
  broadleafTrunk(mesh,far,stem,width,bark,village.ground,r)
  const expected=random(7535)
  for(let i=0;i<24;i++)expected()
  assert.equal(r(),expected())
  // The first ring follows the buried centre vertex.
  for(let i=1;i<=16;i++){
    const [u,h,v]=mesh.positions.slice(i*3,i*3+3)
    assert.ok(h<village.ground(u,v))
  }
})

test('bank roots and tapered forks stay closed, outward and joined at both distances',()=>{
  const mesh=new MeshBuilder(),far:number[]=[]
  broadleafTrunk(mesh,far,stem,width,bark,village.ground,random(7535))
  const trunk=mesh.indices.slice(),distant=far.slice()
  const forks=[]
  for(let i=0;i<9;i++){
    const fork=stem[3+Math.floor(i/3)]
    const a=i*TAU/3+.1*i,d=i===8?.16:1.76
    const dx=d*Math.cos(a),dz=d*Math.sin(a)
    const arm:Point=[fork[0]+dx*.45+.12,fork[1]+.61,fork[2]+dz*.37]
    const tip:Point=[fork[0]+dx,fork[1]+1.04,fork[2]+dz]
    const close=mesh.indices.length,coarse=far.length
    bough(mesh,far,fork,arm,tip,width*.51,bark)
    forks.push({fork,tip,near:mesh.indices.slice(close),far:far.slice(coarse)})
  }
  const g=mesh.geometry()
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  const normals=g.attributes.normal
  for(let i=0;i<normals.count;i++){
    const n=new T.Vector3().fromBufferAttribute(normals,i)
    assert.ok(Math.abs(n.length()-1)<1e-5)
  }
  for(const ids of [mesh.indices,far])checkSkin(g,ids)
  for(const joint of forks){
    for(const ids of [trunk,distant])encloses(g,ids,joint.fork)
    for(const ids of [joint.near,joint.far]){
      encloses(g,ids,joint.fork)
      encloses(g,ids,joint.tip)
    }
  }
  assert.ok(mesh.indices.length/3<=1268)
  assert.ok(far.length/3<=884)
  g.dispose()
})
