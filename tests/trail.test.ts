import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { companionArt } from '../src/art/companions.ts'
import type { Actor } from '../src/art/contracts.ts'
import { StrikeTrail } from '../src/art/effects/trail.ts'
import { Wardrobe } from '../src/art/gear.ts'
import { Hero, type Pose } from '../src/art/hero.ts'
import type { Blow } from '../src/game/attacks.ts'
import type { Role } from '../src/game/roster.ts'

const camera=new T.PerspectiveCamera()
camera.position.set(4,3,-5)
camera.lookAt(0,1,0)

function rig(role:Role,weapon='',trail=new StrikeTrail()){
  const actor:Actor=role==='frog'||role==='powder'?new Hero(role==='powder'):companionArt(role)
  const gear=new Wardrobe(actor,role)
  gear.equip(weapon,'','')
  const frame=(pose:Pose,blow?:Blow,dt=1/60)=>{
    actor.animate(dt,pose)
    gear.update(dt,pose)
    trail.update(dt,actor,pose,blow,weapon,camera)
  }
  return {actor,gear,frame,trail}
}

function check(trail:StrikeTrail,tip:T.Vector3) {
  const {root}=trail,{geometry}=root
  assert.ok(root.visible)
  assert.equal(root.children.length,0)
  assert.equal(root.material.depthWrite,false)
  assert.equal(root.material.forceSinglePass,true)
  const {position,color}=geometry.attributes
  const v=new T.Vector3()
  assert.ok(v.fromBufferAttribute(position,0).distanceTo(tip)<1e-5)
  let maxAlpha=0,extent=0
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i)
    assert.ok(geometry.boundingSphere!.containsPoint(v))
    extent=Math.max(extent,v.distanceTo(tip))
    maxAlpha=Math.max(maxAlpha,color.getW(i))
  }
  assert.ok(extent>.12)
  assert.ok(maxAlpha>.1&&maxAlpha<1)
  return new T.Color().fromBufferAttribute(color,0).getHex()
}

test('one dynamic mesh follows the live grip, including tip offsets and gear swaps',()=>{
  const {actor,gear,trail}=rig('dog')
  const parent=new T.Group()
  parent.add(actor.root)
  parent.rotation.y=.82
  parent.position.set(-17,2,13)
  const mesh=trail.root,vertices=mesh.geometry.attributes.position
  const colors=new Set<number>()
  for(const [weapon,tip] of [
    ['blade',new T.Vector3(.119,1.593,0)],
    ['reed',new T.Vector3(0,2,0)],
    ['ladle',new T.Vector3(0,1.876,-.018)],
  ] as const){
    gear.equip(weapon,'','')
    const prop=actor.root.getObjectByName('gear.'+weapon)!
    for(const swing of [0,.1,.4,.7,1]){
      const pose={swing}
      actor.animate(1/60,pose)
      gear.update(1/60,pose)
      actor.root.position.z+=.08
      trail.update(1/60,actor,pose,'wheel',weapon,camera)
      if(!swing)assert.equal(mesh.visible,false)
    }
    colors.add(check(trail,prop.localToWorld(tip)))
    assert.equal(trail.root,mesh)
    assert.equal(mesh.geometry.attributes.position,vertices)
  }
  assert.equal(colors.size,3)
  gear.dispose()
  trail.dispose()
})

test('unarmed blows switch sides at live wrists, fins and the surface of the egg',()=>{
  const trail=new StrikeTrail()
  for(const role of ['frog','powder','egg','rooster','fish'] as const){
    const {actor,frame}=rig(role,'',trail)
    const bone=role==='frog'||role==='powder'?'palm':role==='rooster'?'primaries':role==='fish'?'paddle':'hand'
    for(const side of [1,-1]){
      const blow=side===1?'jab':'cross'
      frame({},blow)
      assert.equal(trail.root.visible,false)
      for(const pulse of [.1,.35,.6,.83,1])frame({punch:side*pulse},blow)
      const tip=role==='fish'?new T.Vector3(.307*side,-.284,.109):new T.Vector3()
      if(role==='egg')check(trail,actor.root.getObjectByName('body')!.localToWorld(new T.Vector3(.297*side,.324,.65)))
      else check(trail,actor.root.getObjectByName(bone+'.'+side)!.localToWorld(tip))
    }
  }
  trail.dispose()
})

test('no idle or stationary stroke, no rewinding on recovery, and hitstop freezes the batch',()=>{
  const {actor,frame,trail}=rig('frog','blade')
  const {root}=trail
  assert.equal(root.visible,false)
  frame({punch:1})
  assert.equal(root.visible,false)
  for(let i=0;i<20;i++)trail.update(1/60,actor,{punch:1},'jab','blade',camera)
  assert.equal(root.visible,false)
  trail.clear()
  for(const punch of [0,.25,.5,.75,1])frame({punch},'jab')
  assert.ok(root.visible)
  const position=root.geometry.attributes.position
  const contact=new T.Vector3().fromBufferAttribute(position,0)
  const frozen=position.array.slice()
  for(let i=0;i<20;i++)frame({punch:1},'jab',0)
  assert.deepEqual(position.array,frozen)
  frame({punch:.85},'jab')
  assert.ok(root.visible)
  assert.deepEqual(new T.Vector3().fromBufferAttribute(position,0),contact)
  for(let i=0;i<10;i++)frame({punch:.6-i*.06},'jab')
  assert.equal(root.visible,false)
  trail.dispose()
})

test('clear, teleport, large gaps, lead changes and disposal cannot bridge two strokes',()=>{
  const {actor,frame,trail}=rig('frog','reed')
  const {root}=trail
  const attack=()=>{
    frame({})
    frame({},'heavy')
    frame({punch:-.61},'heavy')
    assert.ok(root.visible)
  }
  attack()
  trail.clear()
  assert.equal(root.visible,false)
  frame({punch:-.7},'heavy')
  assert.equal(root.visible,false)
  attack()
  actor.root.position.x+=100
  frame({punch:-.7},'heavy')
  assert.equal(root.visible,false)
  attack()
  frame({punch:-.7},'heavy',.5)
  assert.equal(root.visible,false)
  attack()
  const other=rig('powder','reed',trail)
  other.frame({punch:-.7},'heavy')
  assert.equal(root.visible,false)
  attack()
  let disposed=0
  root.geometry.addEventListener('dispose',()=>disposed++)
  root.material.addEventListener('dispose',()=>disposed++)
  trail.dispose()
  trail.dispose()
  frame({},'heavy')
  frame({punch:-.8},'heavy')
  assert.equal(root.visible,false)
  assert.equal(disposed,2)
})

test('the same world-space sweep has the same length and taper across draw rates',()=>{
  const {actor,trail}=rig('powder')
  const pose={punch:1}
  actor.animate(1/60,pose)
  let reference:Float32Array|undefined
  for(const fps of [30,60,120,300]){
    trail.clear()
    for(let i=0;i<=fps/2;i++){
      actor.root.position.x=6*i/fps
      trail.update(1/fps,actor,pose,'jab','',camera)
    }
    assert.ok(trail.root.visible)
    const positions=trail.root.geometry.attributes.position
    assert.ok(Math.abs(positions.getX(0)-positions.getX(positions.count-1)-.87)<1e-5)
    const batch=new Float32Array(positions.array)
    reference??=batch
    assert.ok(batch.every((n,i)=>Math.abs(n-reference![i])<1e-5))
  }
  trail.dispose()
})

test('hidden props and same-id replacements do not leave a cached stroke behind',()=>{
  const {actor,gear,trail,frame}=rig('powder','ladle')
  const {root}=trail
  frame({},'skill')
  frame({slam:.4},'skill')
  assert.ok(root.visible)
  gear.visible=false
  trail.update(1/60,actor,{slam:.5},'skill','ladle',camera)
  assert.equal(root.visible,false)
  frame({slam:.6},'skill')
  assert.equal(root.visible,false)
  frame({slam:.8},'skill')
  assert.ok(root.visible)
  gear.equip('','','')
  gear.equip('ladle','','')
  frame({slam:.9},'skill')
  assert.equal(root.visible,false)
  frame({slam:1},'skill')
  assert.ok(root.visible)
  frame({})
  assert.equal(root.visible,false)
  gear.dispose()
  trail.dispose()
})
