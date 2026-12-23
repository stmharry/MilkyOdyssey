import {strict as assert} from 'node:assert'
import test from 'node:test'
import {SkinnedMesh, Vector3} from 'three'
import {companionArt} from '../src/art/companions.ts'
import type {Pose} from '../src/art/hero.ts'

function courier(compact=false){
  const actor=companionArt('rabbit')
  actor.detail!(compact)
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true) as SkinnedMesh
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const point=(name:string)=>bone(name).getWorldPosition(new Vector3())
  function pose(pose:Pose,frames=1){
    for(let i=0;i<frames;i++)actor.animate(1/60,pose)
    actor.root.updateMatrixWorld(true)
  }
  return {mesh,bone,point,pose}
}

test('the bare courier hangs both paws in front of the belly over short flat feet',()=>{
  for(const compact of [false,true]){
    const {mesh,bone,point,pose}=courier(compact)
    pose({},26)
    const g=mesh.geometry
    const {skinIndex,skinWeight}=g.attributes
    const {start,count}=g.drawRange
    const visible=new Set(g.index!.array.subarray(start,start+count))
    for(const [lo,hi] of g.userData.carry)for(let i=lo;i<hi;i++)visible.delete(i)
    for(const s of [-1,1]){
      const paw=point('hand.'+s), elbow=point('elbow.'+s)
      assert.ok(paw.y<elbow.y-.09 && paw.z>elbow.z+.09)
      assert.ok(Math.abs(paw.x)<Math.abs(elbow.x))
      const foot=mesh.skeleton.bones.indexOf(bone('boot.'+s))
      const sole=Array.from(visible).filter(i=>skinIndex.getX(i)===foot && skinWeight.getX(i)>.999)
        .map(i=>mesh.getVertexPosition(i,new Vector3()))
      const depth=sole.map(p=>p.z)
      assert.ok(sole.some(p=>Math.abs(p.y)<.005))
      assert.ok(Math.max(...depth)-Math.min(...depth)<.56)
    }
  }
})

test('a bound alternates a two-foot plant with an extended dash under a level stare',()=>{
  const {point,bone,pose}=courier()
  let planted=0,stretched=0
  pose({speed:6},30)
  for(let i=0;i<60;i++){
    pose({speed:6})
    const a=point('boot.-1'), b=point('boot.1')
    assert.ok(Math.abs(a.y-b.y)<.001)
    if(a.y<.1)planted++
    if(a.z<-.78){
      stretched++
      assert.ok(a.y>.47 && b.z<-.78)
      assert.ok(point('head').z-a.z>1.4)
      assert.ok(point('hand.1').z<point('head').z-.45)
      assert.ok(bone('body').rotation.x>1)
      const eye=point('gaze.1').add(point('gaze.-1')).multiplyScalar(.5)
      assert.ok(Math.abs(eye.z-point('mouth').z)<.116)
      assert.equal(bone('mouth').scale.y,1)
    }
  }
  assert.ok(planted>=4 && stretched>=8)
})

test('the second push follows lift-off and the folded tips trail the landing',()=>{
  for(const wait of [5,78]){
    const {bone,point,pose}=courier()
    pose({},wait)
    pose({air:1},10)
    const first=point('boot.1')
    pose({air:1},8)
    const tucked=point('boot.1')
    pose({air:1},11)
    const second=point('boot.1')
    assert.ok(tucked.z>first.z+.3 && tucked.z>second.z+.3)
    assert.ok(tucked.y<first.y-.12 && tucked.y<second.y-.12)
    pose({},9)
    assert.ok(point('boot.1').y<.15)
    const trailing=bone('fold.1').rotation.x
    pose({},30)
    assert.ok(bone('fold.1').rotation.x>trailing+.42)
  }
})
