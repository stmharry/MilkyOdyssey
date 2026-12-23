import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { fishArt } from '../src/art/companions/tide.ts'
import { disposeTree } from '../src/art/mesh.ts'
import type { Pose } from '../src/art/hero.ts'

function swimmer(compact:boolean) {
  const actor=fishArt()
  actor.detail!(compact)
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const {skeleton,geometry:g}=mesh
  const joint=(name:string)=>skeleton.getBoneByName(name)!
  const {start,count}=g.drawRange
  const visible=new Set(g.index!.array.subarray(start,start+count))
  const {skinIndex,skinWeight}=g.attributes
  // Include blended tips, but exclude vertices discarded by this detail level.
  function points(name:string,channel=0) {
    const id=skeleton.bones.indexOf(joint(name))
    const ids=[...visible].filter(i=>skinIndex.getComponent(i,channel)===id&&skinWeight.getComponent(i,channel)>.5)
    assert.ok(ids.length,name)
    return (space?:T.Bone)=>{
      const p=new T.Vector3(), box=new T.Box3()
      const matrix=space?space.matrixWorld.clone().invert().multiply(mesh.matrixWorld):mesh.matrixWorld
      for(const i of ids)box.expandByPoint(mesh.getVertexPosition(i,p).applyMatrix4(matrix))
      return box
    }
  }
  function pose(p:Pose={},frames=1) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    actor.root.updateMatrixWorld(true)
  }
  pose({},26)
  return {joint,points,pose,dispose:()=>disposeTree(actor.root)}
}

test('a held stare and level seam give way to a narrow open gulp',()=>{
  for(const compact of [false,true]){
    const {joint,points,pose,dispose}=swimmer(compact)
    const body=joint('body'), lips=points('lips'), jaw=points('mouth',1)
    const shut=lips(body).union(jaw(body)).getSize(new T.Vector3())
    assert.ok(shut.x>.32&&shut.y<.06)
    for(const s of [-1,1]){
      const eye=points('gaze.'+s)(body).getSize(new T.Vector3())
      assert.ok(eye.x<shut.x*.25&&eye.y<.08)
    }
    const gaze=joint('gaze.1')
    let hold=0,longest=0
    for(let i=0;i<270;i++){
      const before=gaze.position.x
      pose()
      hold=before===gaze.position.x?hold+1:0
      longest=Math.max(longest,hold)
      assert.ok(joint('mouth').position.y===0)
    }
    assert.ok(longest>120)
    pose({mouth:1})
    const open=lips(body).union(jaw(body)).getSize(new T.Vector3())
    assert.ok(open.x<.7*shut.x&&open.y>2*shut.y)
    dispose()
  }
})

test('the upright march lifts each web clear while the other sole stays planted',()=>{
  for(const compact of [false,true]){
    const {joint,points,pose,dispose}=swimmer(compact)
    const soles=[points('boot.-1'),points('boot.1')]
    const lift=[0,0]
    let stride=0
    const walk={speed:6}
    pose(walk,30)
    for(let i=0;i<56;i++){
      pose(walk)
      const feet=soles.map(f=>f())
      const ground=Math.min(feet[0].min.y,feet[1].min.y)
      assert.ok(Math.abs(ground)<.005,'sole at '+ground)
      for(const [s,box] of feet.entries())lift[s]=Math.max(lift[s],box.min.y)
      stride=Math.max(stride,feet[0].max.z-feet[1].max.z)
      assert.ok(Math.abs(joint('body').rotation.x)<.08)
    }
    assert.ok(stride>.66&&lift.every(y=>y>.16))
    dispose()
  }
})

test('the lobes sweep aft and spread again independently of the trunk bank',()=>{
  for(const compact of [false,true]){
    const {joint,points,pose,dispose}=swimmer(compact)
    const fork=joint('fork'), upper=points('lobe.1',1), lower=points('lobe.-1',1)
    const swim:Pose={air:1,stance:'glide'}
    pose(swim,30)
    let wide=0,narrow=Infinity
    for(let i=0;i<94;i++){
      pose(swim)
      const a=upper(fork), b=lower(fork)
      const spread=a.max.x-b.min.x
      assert.ok(a.max.y>0&&b.min.y<0)
      wide=Math.max(wide,spread)
      narrow=Math.min(narrow,spread)
    }
    assert.ok(wide>1.1&&narrow<.8*wide,'fork span '+narrow+'..'+wide)
    dispose()
  }
})

test('long toes clear the floor as the feet tuck and unfold',()=>{
  for(const compact of [false,true]){
    const {points,pose,dispose}=swimmer(compact)
    const feet=[points('boot.-1'),points('boot.1')]
    for(const p of [{air:1,stance:'glide'} as const,{}]){
      for(let i=0;i<36;i++){
        pose(p)
        for(const foot of feet){
          const height=foot().min.y
          assert.ok(height>=-.005,'toe height '+height)
        }
      }
    }
    dispose()
  }
})
