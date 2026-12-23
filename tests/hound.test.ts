import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { dogArt } from '../src/art/companions/hound.ts'
import type { Pose } from '../src/art/hero.ts'
import { disposeTree } from '../src/art/mesh.ts'

test('奶狗 carries the entire laugh in one skin, even at chase distance',()=>{
  const actor=dogArt(), {root}=actor
  const meshes:T.Mesh[]=[]
  root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
  assert.equal(meshes.length,1)
  const mesh=meshes[0]
  assert.ok(mesh instanceof T.SkinnedMesh)
  const g=mesh.geometry
  assert.deepEqual(g.userData.carry,[])
  const bite=root.getObjectByName('bite')!
  assert.equal(bite.parent,root.getObjectByName('head'))
  assert.equal(bite.children.length,0)
  assert.ok(Math.abs(bite.getWorldPosition(new T.Vector3()).y-1.427)<.03)
  const full=g.drawRange.count/3
  assert.ok(full<24000)
  const ray=new T.Raycaster()
  // Probe in bite space so a head turn, lean or roll moves the camera too.
  function sample(x:number,y:number){
    ray.set(bite.localToWorld(new T.Vector3(x,y,1)),new T.Vector3(0,0,-1).transformDirection(bite.matrixWorld))
    const hit=ray.intersectObject(mesh)[0]
    assert.ok(hit?.face)
    const id=hit.face.a
    const color=new T.Color().fromBufferAttribute(g.attributes.color,id)
    return {color,depth:-bite.worldToLocal(hit.point).z}
  }
  const poses:Pose[]=[{}, {stance:'talk',mouth:1,look:.24}, {speed:6}, {punch:-1,swing:.37},
    {stance:'glide',air:1}, {charge:1}, {roll:.5}, {climb:1.2}, {stance:'stun',hurt:.6}]
  for(const compact of [false,true]){
    actor.detail!(compact)
    assert.ok(compact?g.drawRange.count/3<.63*full:g.drawRange.count/3===full)
    for(const pose of poses){
      actor.animate(.24,pose)
      root.updateMatrixWorld(true)
      for(const s of [-1,1]){
        const eye=sample(.21*s,.33)
        assert.ok(eye.color.r<.04&&eye.depth<.14,'squeezed lid')
        const corner=sample(.19*s,0)
        assert.ok(corner.depth>.046&&corner.depth<.08,'stick sits against the two mouth corners')
      }
      const throat=sample(.021,0), tongue=sample(.021,-.097)
      assert.ok(throat.color.r<.02&&throat.depth>.193,'open shadowed cavity')
      assert.ok(tongue.color.r>tongue.color.g*3&&tongue.depth<.16,'tongue in front of the throat')
      for(const y of [.116,-.135]){
        const tooth=sample(.021,y)
        assert.ok(tooth.color.g>.4&&tooth.depth<.07,'exposed incisors')
      }
    }
  }
  disposeTree(root)
})

test('奶狗 plants diagonal pairs and keeps all four paws down through the chuckle',()=>{
  const actor=dogArt(), {root}=actor
  const joint=(name:string)=>root.getObjectByName(name)!
  const a=joint('hand.1'), b=joint('hand.-1'), c=joint('boot.-1'), d=joint('boot.1')
  const base=a.position.y
  let reversals=0, previous=0
  for(let i=0;i<180;i++){
    actor.animate(1/60,{speed:5.8})
    assert.equal(a.position.y,c.position.y)
    assert.equal(b.position.y,d.position.y)
    assert.equal(Math.min(a.position.y,b.position.y),base)
    const raised=a.position.y>base+.14?1:b.position.y>base+.14?-1:0
    if(raised&&raised!==previous){previous=raised;reversals++}
  }
  assert.ok(reversals>=10)
  actor.animate(2,{})
  let pulse=0,still=0,ear=0,tail=0
  for(let i=0;i<360;i++){
    const y=joint('body').position.y
    actor.animate(1/60,{})
    const delta=Math.abs(joint('body').position.y-y)
    if(delta>.006)pulse++
    if(delta<.001)still++
    ear=Math.max(ear,Math.abs(joint('ear.1').rotation.z))
    tail=Math.max(tail,Math.abs(joint('tip').rotation.z))
    for(const paw of [a,b,c,d])assert.ok(Math.abs(paw.position.y-base)<1e-6)
  }
  assert.ok(pulse>8&&still>240,'short bursts separated by quiet breathing')
  assert.ok(ear>.035&&ear<.1&&tail>.1)
  disposeTree(root)
})

test('the tall shoulders and short legs stay in bounds as the rear paws climb',()=>{
  const actor=dogArt(), {root}=actor
  const skin=root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
  const g=skin.geometry, p=new T.Vector3()
  const bounds=new T.Box3().setFromBufferAttribute(g.attributes.position as T.BufferAttribute)
  assert.ok(bounds.max.y>2.05&&bounds.max.y<2.2)
  assert.ok(bounds.min.z< -1.35&&bounds.max.z<1)
  for(const compact of [false,true]){
    actor.detail!(compact)
    const {start,count}=g.drawRange
    const drawn=new Set(g.index!.array.subarray(start,start+count))
    for(const climb of [0,Math.PI/2,Math.PI,1.5*Math.PI]){
      actor.animate(.35,{air:1,climb})
      root.updateMatrixWorld(true)
      bounds.makeEmpty()
      for(const id of drawn)bounds.expandByPoint(skin.getVertexPosition(id,p).applyMatrix4(skin.matrixWorld))
      assert.ok(bounds.min.y>=-.005&&bounds.min.y<.16)
    }
  }
  disposeTree(root)
})
