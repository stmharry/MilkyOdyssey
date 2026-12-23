import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { Collision, initPhysics, Motor } from '../src/engine/physics.ts'
import { distance, mix, TAU } from '../src/engine/math.ts'
import { at } from '../src/world/region.ts'
import { region } from '../src/world/regions/region-4.ts'
import type { Wall } from '../src/world/valley.ts'

const {land,arena,points}=region
const walls:Wall[]=[]
const props=region.decorate(land,walls)

test('snow pass has flat approaches, a dry combat ring and two distinct climbing steps',()=>{
  const {back,next,seal,jump,ledge,foot,peak}=points
  assert.equal(distance(at(seal),arena.center),8)
  assert.ok(Math.hypot(arena.center.x,arena.center.z)<=land.limit-13)
  assert.equal(arena.foes.filter(([,x,z])=>distance({x,z},arena.center)<arena.radius).length,2)
  for(const [x,z,radius] of [[back[0],back[1],5],[next[0],next[1],5],
    [arena.center.x,arena.center.z,10]]){
    const base=land.ground(x,z)
    assert.ok(base>land.water)
    for(let i=0;i<32;i++)for(let k=1;k<=5;k++){
      const a=i*TAU/32,d=radius*k/5
      assert.equal(land.ground(x+d*Math.sin(a),z+d*Math.cos(a)),base)
    }
  }
  const y=(key:string)=>land.floor(points[key][0],points[key][1])
  assert.equal(distance(at(jump),at(ledge)),6)
  assert.ok(y('ledge')-y('jump')>=2.5&&y('ledge')-y('jump')<=3)
  assert.ok(land.floor(jump[0],(jump[1]+ledge[1])/2)<y('jump')-2)
  assert.equal(distance(at(foot),at(peak)),4)
  assert.ok(y('peak')-y('foot')>=5&&y('peak')-y('foot')<=7)
})

test('the route through the post shelter and all interaction sites admit the hero',async()=>{
  await initPhysics()
  const p=new Collision(land,walls)
  try {
    for(const [x,z] of [...Object.values(points),...region.dew,...region.secrets,...arena.crates,
      ...arena.foes.map(([,u,v])=>[u,v])]){
      const site={x,z}
      assert.equal(p.resume(site),site,JSON.stringify(site))
    }
    for(const [x,z,u,v] of land.roads)for(let i=0;i<=16;i++){
      const site={x:mix(x,u,i/16),z:mix(z,v,i/16)}
      assert.equal(p.resume(site),site,JSON.stringify(site))
    }
  } finally { p.dispose() }
})

test('a single jump stops below the ice lip, a second jump clears it',async()=>{
  await initPhysics()
  const p=new Collision(land,walls)
  try {
    const m=new Motor(p,()=>{})
    for(const twice of [false,true]){
      const [x,z]=points.jump
      m.reset({x,z:z+2})
      for(let i=0;i<98;i++){
        m.update(1/60,{x:0,z:-1,speed:6.32,jump:i===21||twice&&i===45,jumpHeld:true,dodge:false,doubleJump:true})
      }
      assert.equal(m.position.z<points.ledge[1],twice)
      assert.ok(m.grounded)
    }
  } finally { p.dispose() }
})

test('merged snow scenery is finite and stays within the mobile geometry budget',()=>{
  let calls=0,triangles=0
  for(const prop of props){
    prop.update?.(2.47)
    prop.root.updateMatrixWorld()
    prop.root.traverse(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      if(!(o instanceof T.Mesh||o instanceof T.Points))return
      calls++
      const g=o.geometry as T.BufferGeometry
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
      if(o instanceof T.Mesh)triangles+=(g.index??g.attributes.position).count/3
    })
  }
  assert.ok(calls<=55)
  assert.ok(triangles<=85000)
})

test('the snow-covered crags stay outside the arena, roads and points of interest',()=>{
  const ridge=props.find(p=>p.root.name==='飛霜山脊')!.root
  ridge.updateMatrixWorld()
  const ray=new T.Raycaster(),c=arena.center
  const origin=new T.Vector3(),dir=new T.Vector3()
  ray.far=arena.radius+1.8
  for(let i=0;i<72;i++){
    const a=i*TAU/72
    for(const y of [.08,1.1,2.64]){
      ray.set(origin.set(c.x,land.ground(c.x,c.z)+y,c.z),dir.set(Math.sin(a),0,Math.cos(a)))
      assert.equal(ray.intersectObject(ridge).length,0,'spoke '+i)
    }
  }
  const clear=(x:number,z:number)=>{
    ray.far=80-land.floor(x,z)
    ray.set(origin.set(x,80,z),dir.set(0,-1,0))
    assert.equal(ray.intersectObject(ridge).length,0,'mountain over '+x+', '+z)
  }
  for(const [x,z] of [...Object.values(points),...region.dew,...region.secrets])clear(x,z)
  for(const [x,z,u,v] of land.roads)for(let k=0;k<=8;k++)clear(mix(x,u,k/8),mix(z,v,k/8))
})
