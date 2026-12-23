import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { fishArt, roosterArt } from '../src/art/companions/tide.ts'
import type { Actor } from '../src/art/contracts.ts'
import { disposeTree } from '../src/art/mesh.ts'
import { Wardrobe } from '../src/art/gear.ts'
import type { Pose } from '../src/art/hero.ts'

function rig(actor:Actor) {
  const {root}=actor
  const skins:T.SkinnedMesh[]=[]
  root.traverse(o=>{if(o instanceof T.SkinnedMesh)skins.push(o)})
  assert.equal(skins.length,1)
  const mesh=skins[0], g=mesh.geometry, bones=mesh.skeleton.bones
  function pose(p:Pose={},frames=1) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    root.updateMatrixWorld(true)
  }
  const joint=(name:string)=>mesh.skeleton.getBoneByName(name)!
  function bounds(name:string,minY=0) {
    const box=new T.Box3(), point=new T.Vector3()
    const {skinIndex,position}=g.attributes
    const id=bones.indexOf(joint(name))
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)===id&&position.getY(i)>=minY)
        box.expandByPoint(mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld))
    }
    assert.ok(!box.isEmpty(),name)
    return box
  }
  pose({},26)
  return {actor,mesh,g,pose,joint,bounds}
}

test('the low breast rests over short shanks and the swept train clears the crown',()=>{
  const {actor,joint,bounds,pose}=rig(roosterArt())
  assert.ok(bounds('body').min.y<.24)
  assert.ok(bounds('knee.1').max.y<.43)
  assert.ok(bounds('train',1.48).min.x>bounds('comb').max.x+.12)
  assert.ok(bounds('train').max.y>1.76)
  const span=()=>bounds('primaries.1').max.x-bounds('primaries.-1').min.x
  const folded=span()
  assert.ok(folded<1.62)
  assert.ok(Math.abs(bounds('boot.-1').min.y)<.01)
  const hackles=joint('hackles').rotation.x
  pose({mouth:1})
  assert.ok(joint('hackles').rotation.x<hackles-.02)
  assert.ok(joint('beak').rotation.x>.4)
  const glide:Pose={stance:'glide',air:1}
  pose(glide)
  const opening=span()
  assert.ok(opening>folded&&opening<folded*1.55)
  pose(glide,31)
  assert.ok(span()>folded*1.9)
  assert.ok(bounds('boot.1').max.z<0)
  const before=joint('primaries.1').rotation.z
  pose(glide,35)
  assert.ok(Math.abs(joint('primaries.1').rotation.z-before)>.075)
  pose({},36)
  assert.ok(span()<1.62)
  assert.ok(Math.abs(bounds('boot.1').min.y)<.01)
  disposeTree(actor.root)
})

test('the koi banks before the stem and fork, and sculls with opposite paddles',()=>{
  const {actor,joint,bounds,pose}=rig(fishArt())
  assert.ok(Math.abs(bounds('boot.1').min.y)<.01)
  assert.ok(bounds('paddle.-1').min.y+.06<bounds('paddle.1').min.y)
  const tail=bounds('fork')
  assert.ok(tail.max.x>.71&&tail.max.y-tail.min.y>.6)
  assert.equal(joint('fork').parent,joint('fluke'))
  const swim:Pose={stance:'glide',air:1,speed:6}
  pose(swim,32)
  assert.ok(bounds('boot.-1').max.z<0&&bounds('boot.-1').min.y>.18)
  const peaks=[-Infinity,-Infinity,-Infinity], frames=[0,0,0]
  let scull=0
  for(let i=0;i<93;i++) {
    pose(swim)
    const wave=[joint('body').rotation.z,joint('fluke').rotation.y,joint('fork').rotation.y]
    for(const [n,value] of wave.entries()){
      if(value>peaks[n]){peaks[n]=value;frames[n]=i}
    }
    scull=Math.max(scull,Math.abs(joint('paddle.-1').rotation.z+joint('paddle.1').rotation.z))
  }
  assert.ok(peaks[0]>.22&&peaks[1]>.46&&peaks[2]>.46&&scull>.65)
  for(const i of [1,2]){
    const lag=(frames[i]-frames[i-1]+92)%92
    assert.ok(lag>7&&lag<21,'successive crests are '+lag+' frames apart')
  }
  pose({speed:5},42)
  assert.ok(Math.abs(joint('body').rotation.z)<.14)
  disposeTree(actor.root)
})

test('the lamp and bezel lift off without taking the eyes or coral smile with them',()=>{
  const {actor,mesh,g,pose,joint}=rig(fishArt())
  const carried:[number,number][]=g.userData.carry
  assert.equal(carried.length,2)
  const prop=(i:number)=>carried.some(([a,b])=>a<=i&&i<b)
  const ray=new T.Raycaster()
  const body=joint('body')
  function first(x:number,y:number) {
    ray.set(body.localToWorld(new T.Vector3(x,y-.54,3)),
      new T.Vector3(0,0,-1).transformDirection(body.matrixWorld))
    return ray.intersectObject(mesh)[0].face!.a
  }
  for(const compact of [false,true]) {
    actor.detail!(compact)
    assert.ok(prop(first(0,1.784)))
    assert.ok(prop(first(.327,1.234)))
    for(const [x,y] of [[0,1.121],[.089,1.14],[.149,1.294],[-.149,1.294]]){
      const i=first(x,y)
      assert.ok(!prop(i))
      const name=mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
      assert.match(name,/^(gaze\.|lips)/)
    }
  }
  const closed=joint('mouth').position.y
  pose({mouth:1})
  assert.ok(joint('mouth').position.y<closed-.064)
  assert.ok(joint('lips').scale.x<.9)
  disposeTree(actor.root)
})

test('both faces blink and glance, keeping one skin and live grips at both detail levels',()=>{
  for(const role of ['rooster','fish'] as const) {
    const {actor,mesh,g,joint,pose}=rig(role==='fish'?fishArt():roosterArt())
    const {skinWeight,finish,position}=g.attributes
    assert.equal(finish.count,position.count)
    for(let i=0;i<position.count;i++)
      assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
    const full=g.drawRange.count
    actor.detail!(true)
    assert.ok(g.drawRange.count<full*.85)
    actor.detail!(false)
    assert.equal(g.drawRange.count,full)
    const lid=joint('blink.1'), gaze=joint('gaze.1')
    let low=1,high=0,left=1,right=-1
    for(let i=0;i<165;i++){
      actor.animate(1/30,{})
      low=Math.min(low,lid.scale.y)
      high=Math.max(high,lid.scale.y)
      left=Math.min(left,gaze.position.x)
      right=Math.max(right,gaze.position.x)
    }
    assert.ok(low>0&&low<.12&&high>.93&&right-left>.015)
    const gear=new Wardrobe(actor,role)
    gear.equip('blade','bell','scarf')
    const weapon=actor.root.getObjectByName('gear.blade')!
    const socket=joint(role==='fish'?'paddle.-1':'wing.-1')
    const grip=role==='fish'?new T.Vector3(-.307,-.284,.109):new T.Vector3(-.323,-.377,.198)
    const poses:Pose[]=[{},{speed:6},{stance:'glide',air:1},{charge:1},{punch:-1},{swing:1},{roll:.5}]
    for(const p of poses) {
      pose(p,18)
      gear.update(.3,p)
      actor.root.updateMatrixWorld(true)
      const v=weapon.getWorldPosition(new T.Vector3())
      assert.ok(socket.worldToLocal(v).distanceTo(grip)<1e-5)
      assert.ok(mesh.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
      assert.ok(new T.Box3().setFromObject(weapon,true).min.y>=0,role+JSON.stringify(p))
    }
    gear.dispose()
    disposeTree(actor.root)
  }
})
