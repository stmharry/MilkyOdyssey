import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Mesh, SkinnedMesh, Vector3 } from 'three'
import { companionArt } from '../src/art/companions.ts'
import type { Pose } from '../src/art/hero.ts'

// Full and compact triangle counts before this pass.
const budgets={mouse:[6800,3552],cat:[8660,4082],rabbit:[8216,3506]}

function traveler(role:keyof typeof budgets) {
  const actor=companionArt(role)
  const meshes:Mesh[]=[]
  actor.root.traverse(o=>{if(o instanceof Mesh)meshes.push(o)})
  assert.equal(meshes.length,1)
  const mesh=meshes[0]
  assert.ok(mesh instanceof SkinnedMesh)
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const world=(name:string)=>bone(name).getWorldPosition(new Vector3())
  function pose(p:Pose,frames=1) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    actor.root.updateMatrixWorld(true)
  }
  return {actor,mesh,bone,world,pose}
}

test('clean studio cuts whole prop triangles in either detail level and preserves the face',()=>{
  for(const role of ['mouse','cat','rabbit'] as const) {
    const {actor,mesh,bone,world,pose}=traveler(role)
    const g=mesh.geometry, {position,skinIndex,finish}=g.attributes
    const props=new Uint8Array(position.count)
    for(const [lo,hi] of g.userData.carry)props.fill(1,lo,hi)
    const eyes=['gaze.-1','gaze.1'].map(name=>mesh.skeleton.bones.indexOf(bone(name)))
    const surfaces=new Set<number>()
    for(let i=0;i<position.count;i++){
      if(eyes.includes(skinIndex.getX(i)))assert.equal(props[i],0)
      if(!props[i])surfaces.add(finish.getX(i))
    }
    assert.ok(surfaces.size>=3)
    for(const compact of [false,true]){
      actor.detail!(compact)
      const {start,count}=g.drawRange,indices=g.index!.array
      assert.ok(count/3<=budgets[role][Number(compact)],role)
      let removed=0
      for(let i=start;i<start+count;i+=3){
        const a=props[indices[i]]
        assert.equal(a,props[indices[i+1]])
        assert.equal(a,props[indices[i+2]])
        removed+=a
      }
      assert.ok(removed>0&&removed<count/6)
    }
    pose({stance:'talk',mouth:1,look:.23},20)
    const muzzle=world('mouth')
    assert.ok(muzzle.y<world('blink.1').y)
    assert.ok(muzzle.distanceTo(world('blink.1'))<.42)
    assert.ok(world('hand.-1').y>0)
  }
})

test('merchant props stay off the waving wrist and the feet stay put',()=>{
  const {mesh,bone,world,pose}=traveler('mouse')
  const counter=mesh.skeleton.bones.indexOf(bone('hand.1'))
  const wave=mesh.skeleton.bones.indexOf(bone('hand.-1'))
  const ear=mesh.skeleton.bones.indexOf(bone('fan.-1'))
  const owned=new Set<number>()
  for(const [lo,hi] of mesh.geometry.userData.carry){
    for(let i=lo;i<hi;i++)owned.add(mesh.geometry.attributes.skinIndex.getX(i))
  }
  assert.ok(owned.has(counter)&&owned.has(ear)&&!owned.has(wave))
  let low=Infinity,high=-Infinity
  for(let i=0;i<100;i++){
    pose({},2)
    low=Math.min(low,world('hand.-1').y)
    high=Math.max(high,world('hand.-1').y)
    assert.ok(Math.abs(world('boot.-1').y-world('boot.1').y)<.004)
  }
  assert.ok(high-low>.45)
})

test('cat crouches, glances and trades extended hooks with each climbing step',()=>{
  const {bone,world,pose}=traveler('cat')
  pose({},24)
  assert.ok(world('head').y<1.05)
  const glance=bone('gaze.1').position.x
  pose({},85)
  assert.ok(Math.abs(bone('gaze.1').position.x-glance)>.03)
  for(const s of [-1,1]){
    pose({climb:s*Math.PI/2,air:1},18)
    const reach=world('hand.'+s)
    assert.ok(reach.y>world('hand.'+(-s)).y+.5)
    assert.ok(world('boot.'+s).y<world('boot.'+(-s)).y)
    assert.ok(bone('hook.'+s+'.0').scale.z>1)
    assert.ok(reach.distanceTo(world('foreleg.'+s))<1e-5)
    assert.ok(world('plume').distanceTo(world('blink.-1'))>1)
  }
  pose({},32)
  assert.ok(bone('hook.1.0').scale.z<.4)
})

test('rabbit ear tips separate in profile, trail the paired kick and rise after landing',()=>{
  const {mesh,bone,world,pose}=traveler('rabbit')
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes
  const tips=[-1,1].map(s=>{
    const fold=mesh.skeleton.bones.indexOf(bone('fold.'+s))
    let top=-1
    for(let i=0;i<position.count;i++){
      if(skinIndex.getY(i)===fold&&skinWeight.getY(i)>.99&&
        (top<0||position.getY(i)>position.getY(top)))top=i
    }
    assert.ok(top>=0)
    return ()=>mesh.getVertexPosition(top,new Vector3())
  })
  pose({},30)
  assert.ok(tips[1]().z-tips[0]().z>.3)
  const rest=tips.map(point=>point().y)
  pose({air:1,speed:6},30)
  for(const s of [-1,1]){
    assert.ok(world('boot.'+s).z<-.3)
    assert.ok(world('boot.'+s).y>.37)
  }
  const flight=tips.map(point=>point().y)
  pose({},35)
  tips.forEach((point,i)=>{
    assert.ok(flight[i]<rest[i]-.22)
    assert.ok(point().y>flight[i]+.22)
  })
})
