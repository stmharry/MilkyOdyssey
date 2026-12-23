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
  const g=mesh.geometry
  const {start,count}=g.drawRange
  const visible=new Set(g.index!.array.subarray(start,start+count))
  for(const [lo,hi] of g.userData.carry)for(let i=lo;i<hi;i++)visible.delete(i)
  function vertices(name:string){
    const joint=mesh.skeleton.bones.indexOf(bone(name))
    return Array.from(visible).filter(i=>g.attributes.skinIndex.getX(i)===joint)
  }
  return {mesh,bone,point,pose,vertices}
}

test('the bare courier hangs both paws in front of the belly over short flat feet',()=>{
  for(const compact of [false,true]){
    const {mesh,point,pose,vertices}=courier(compact)
    pose({},26)
    const {skinWeight}=mesh.geometry.attributes
    for(const s of [-1,1]){
      const paw=point('hand.'+s), elbow=point('elbow.'+s)
      assert.ok(paw.y<elbow.y-.09 && paw.z>elbow.z+.09)
      assert.ok(Math.abs(paw.x)<Math.abs(elbow.x))
      const sole=vertices('boot.'+s).filter(i=>skinWeight.getX(i)>.999)
        .map(i=>mesh.getVertexPosition(i,new Vector3()))
      const depth=sole.map(p=>p.z)
      assert.ok(sole.some(p=>Math.abs(p.y)<.005))
      assert.ok(Math.max(...depth)-Math.min(...depth)<.56)
    }
  }
})

test('the golden silhouette keeps two upright ears apart through a bound and landing',()=>{
  for(const compact of [false,true]){
    const {mesh,bone,pose,vertices}=courier(compact)
    const {color,position}=mesh.geometry.attributes
    const trunk=vertices('body')
    assert.ok(trunk.length>0)
    for(const i of trunk){
      assert.ok(color.getX(i)>.8 && color.getY(i)>.25 && color.getZ(i)<.1)
    }
    const ears=[-1,1].map(s=>{
      const ids=vertices('sail.'+s)
      const top=ids.reduce((a,b)=>position.getY(a)>position.getY(b)?a:b)
      return {s,ids,top}
    })
    for(const [action,frames] of [[{},26],[{speed:6},33],[{air:1},32],[{},26]] as const){
      for(let i=0;i<frames;i++){
        pose(action)
        const head=bone('head').matrixWorld.clone().invert()
        const local=(id:number)=>mesh.getVertexPosition(id,new Vector3()).applyMatrix4(head)
        for(const {s,ids,top} of ears){
          const root=bone('sail.'+s).position
          assert.ok(local(top).y-root.y>.7)
          // Check the inner edges too, since the tips alone can clear a crossing.
          for(const id of ids)assert.ok(s*local(id).x>.055)
        }
        if(i===frames-1 && !('air' in action || 'speed' in action)){
          const [left,right]=ears.map(({top})=>local(top))
          assert.ok(right.z-left.z>.28)
          assert.ok(Math.min(left.y,right.y)>1.55)
        }
      }
    }
  }
})

test('the pupils and mouth stay put through both kicks, with just a small opening for speech',()=>{
  const {bone,pose}=courier()
  const face=['gaze.-1','gaze.1','twitch','mouth'].map(bone)
  const rest=face.map(joint=>joint.position.clone())
  for(const action of [{},{speed:6},{air:1},{punch:1},{}]){
    for(let i=0;i<36;i++){
      pose(action)
      face.forEach((joint,j)=>assert.ok(joint.position.distanceTo(rest[j])<.001))
      assert.equal(bone('mouth').scale.y,1)
    }
  }
  pose({stance:'talk',mouth:1})
  assert.ok(bone('mouth').scale.y>1 && bone('mouth').scale.y<2)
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

test('both heels recoil together while the tips settle a beat after landing',()=>{
  for(const wait of [5,78]){
    const {bone,point,pose}=courier()
    pose({},wait)
    pose({air:1},10)
    const first=point('boot.1')
    pose({air:1},8)
    const tucked=point('boot.1')
    pose({air:1},11)
    const second=point('boot.1')
    assert.ok(tucked.z>first.z+.48 && tucked.z>second.z+.48)
    assert.ok(tucked.y<first.y-.22 && tucked.y<second.y-.22)
    assert.ok(Math.abs(point('boot.-1').z-second.z)<.001)
    const recoil=bone('fold.1').rotation.x
    assert.ok(recoil<-.12 && recoil>-.3)
    pose({},9)
    assert.ok(point('boot.1').y<.15)
    const trailing=bone('fold.1').rotation.x
    assert.ok(trailing>recoil && trailing<-.05)
    pose({},30)
    assert.ok(Math.abs(bone('fold.1').rotation.x)<.01)
  }
})
