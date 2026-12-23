import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Mesh,Vector3} from 'three'
import {spoonTrail,spring,teacup,waterDrops} from '../src/art/bowls.ts'
import {seeds} from '../src/game/seeds.ts'
import {village} from '../src/world/valley.ts'
import {effect} from '../src/engine/sound/cues.ts'

test('seven distinct flowers can fold and reopen inside their lens and path clearances',()=>{
  const topologies=new Set<number>()
  let triangles=0
  for(const [i,{name}] of seeds.entries()){
    const b=teacup(i)
    const geo=b.living.geometry
    topologies.add(geo.index!.count)
    assert.ok(geo.morphAttributes.position)
    assert.equal(geo.morphAttributes.position.length,1)
    const base=geo.getAttribute('position')
    const closed=geo.morphAttributes.position[0]
    let changing=0
    for(let j=0;j<base.count;j++){
      const p=new Vector3().fromBufferAttribute(base,j),q=new Vector3().fromBufferAttribute(closed,j)
      assert.ok(Number.isFinite(p.lengthSq()+q.lengthSq()),name)
      if(p.distanceToSquared(q)>1e-6)changing++
    }
    assert.ok(changing>40&&changing<base.count,name)
    b.update(1,0,0,false)
    assert.ok(!b.living.visible&&!b.ready.visible)
    b.update(1,7,0,false)
    assert.ok(b.living.visible&&!b.ready.visible)
    assert.equal(b.living.morphTargetInfluences![0],1)
    b.update(1,8,0,false)
    assert.ok(b.ready.visible)
    b.update(1,8,1,false)
    assert.ok(!b.ready.visible)
    assert.equal(b.living.morphTargetInfluences![0],0)
    const {min,max}=new Box3().setFromObject(b.living)
    assert.ok(min.x>-.98&&max.x<.98&&max.y<2.514&&min.z>-.88&&max.z<.88,name)
    b.root.traverse(o=>{if(o instanceof Mesh)triangles+=o.geometry.index!.count/3})
  }
  assert.equal(topologies.size,seeds.length)
  assert.ok(triangles<50000)
  const trail=spoonTrail((x,z)=>village.floor(x,z))
  assert.ok(trail.geometry.index!.count/3<4500)
})

test('the eighth bowl stays on the water, clear of both bamboo supports throughout the bob',()=>{
  const well=spring()
  well.update(0,false)
  assert.equal(well.bowl.visible,false)
  const water=waterDrops()
  water.update(0)
  assert.equal(water.root.visible,false)
  water.update(.51)
  assert.ok(water.root.visible)
  assert.equal(water.root.children.filter(c=>c instanceof Mesh&&c.scale.y>1).length,8)
  water.update(1.41)
  assert.equal(water.root.visible,false)
  const q=new Vector3()
  for(let n=0;n<120;n++){
    well.update(n*.173,true,1)
    const meal=well.bowl
    assert.ok(meal.visible)
    assert.ok(meal.position.y-.072<.44&&meal.position.y>.45)
    meal.updateMatrix()
    const p=meal.geometry.getAttribute('position')
    for(let i=0;i<p.count;i++){
      q.fromBufferAttribute(p,i).applyMatrix4(meal.matrix)
      const t=(q.y-.31)/1.05
      const x=-.074+t*.122,z=.46-.209*t
      const clearance=Math.hypot(q.x-x,Math.abs(q.z)-z)
      assert.ok(clearance>.064,'Bamboo entered the bowl or chopsticks')
      if(q.y<.52)assert.ok(Math.hypot(q.x,q.z)<.713)
    }
  }
})

test('pouring plays eight accelerating drops, then one wooden note before the bloom',()=>{
  const at:number[]=[]
  let end=0
  effect('pour',(color,_,duration,__,shape={})=>{
    if(color==='skin')at.push(shape.delay??0)
    if(color==='wood')end=shape.delay??0
    assert.ok((shape.delay??0)+duration<1.062)
  })
  assert.equal(at.length,8)
  for(let i=1;i<8;i++){
    assert.ok(at[i]>at[i-1])
    if(i>=2)assert.ok(at[i]-at[i-1]<at[i-1]-at[i-2])
  }
  assert.ok(end>at[7])
})
