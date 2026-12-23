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
  return {joint,mesh,points,pose,dispose:()=>disposeTree(actor.root)}
}

test('gold cheeks taper to a pale belly, with both blades clear of the folded paddles',()=>{
  for(const compact of [false,true]){
    const {joint,mesh,points,pose,dispose}=swimmer(compact)
    const body=joint('body'), id=mesh.skeleton.bones.indexOf(body)
    const g=mesh.geometry
    const props:[number,number][]=g.userData.carry
    // Stop at the hip plane so the swept tail cannot fill in the waist.
    const ray=new T.Raycaster(undefined,undefined,0,3)
    const front=new T.Vector3(0,0,-1).transformDirection(body.matrixWorld)
    function skin(x:number,y:number){
      ray.set(body.localToWorld(new T.Vector3(x,y-.54,3)),front)
      return ray.intersectObject(mesh).find(hit=>{
        const i=hit.face!.a
        return g.attributes.skinIndex.getX(i)===id&&
          !props.some(([lo,hi])=>lo<=i&&i<hi)
      })
    }
    const color=(x:number,y:number)=>new T.Color().fromBufferAttribute(
      mesh.geometry.attributes.color,skin(x,y)!.face!.a)
    const cheek=color(.38,1.35), belly=color(0,.77)
    assert.ok(cheek.r>.9&&cheek.g>.5&&cheek.b<.08)
    assert.ok(belly.r>.9&&belly.g>.85&&belly.b>.6)
    assert.ok(skin(.46,1.35)&&!skin(.46,.72))
    const blades=[points('lobe.1',1),points('lobe.-1',1)]
    const paddles=[points('rays.-1',1),points('rays.1',1)]
    for(let i=0;i<96;i++){
      pose()
      const [top,bottom]=blades.map(f=>f())
      const [left,right]=paddles.map(f=>f())
      assert.ok(top.min.y>bottom.max.y+.24)
      assert.ok(Math.min(top.max.x,bottom.max.x)>right.max.x+.19)
      assert.ok(left.min.x<-.54&&right.max.x>.54)
      assert.ok(left.min.y>.38&&right.min.y>.38)
    }
    dispose()
  }
})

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

test('the upright glide skims the ground with alternating pelvic fans and sculls with both fins',()=>{
  for(const compact of [false,true]){
    const {joint,points,pose,dispose}=swimmer(compact)
    assert.ok(!joint('leg.1')&&!joint('knee.-1'))
    const soles=[points('boot.-1'),points('boot.1')]
    const blades=[points('rays.-1',1),points('rays.1',1)]
    const lift=[0,0],stroke=[0,0]
    let stride=0
    const walk={speed:6}
    pose(walk,30)
    for(let i=0;i<56;i++){
      pose(walk)
      const feet=soles.map(f=>f())
      const ground=Math.min(feet[0].min.y,feet[1].min.y)
      assert.ok(ground>=0&&ground<.008,'fan at '+ground)
      for(const [s,box] of feet.entries())lift[s]=Math.max(lift[s],box.min.y)
      stride=Math.max(stride,feet[0].max.z-feet[1].max.z)
      const [left,right]=blades.map(f=>f(joint('body')).max.z)
      stroke[0]=Math.max(stroke[0],left-right)
      stroke[1]=Math.max(stroke[1],right-left)
      assert.ok(Math.abs(joint('body').rotation.x)<.08)
    }
    assert.ok(stride>.259&&lift.every(y=>y>.1))
    assert.ok(stroke.every(z=>z>.21),'paddle strokes '+stroke)
    dispose()
  }
})

test('the vertical lobes sweep aft and spread again independently of the trunk bank',()=>{
  for(const compact of [false,true]){
    const {joint,points,pose,dispose}=swimmer(compact)
    const fork=joint('fork'), upper=points('lobe.1',1), lower=points('lobe.-1',1)
    const swim:Pose={air:1,stance:'glide'}
    pose(swim,30)
    let wide=0,narrow=Infinity
    for(let i=0;i<94;i++){
      pose(swim)
      const a=upper(fork), b=lower(fork)
      const spread=a.max.y-b.min.y
      assert.ok(a.max.y>0&&b.min.y<0)
      assert.ok(joint('body').rotation.x>.45)
      assert.ok(a.min.z<-.35&&b.min.z<-.35)
      wide=Math.max(wide,spread)
      narrow=Math.min(narrow,spread)
    }
    assert.ok(wide>1.1&&narrow<.8*wide,'fork span '+narrow+'..'+wide)
    dispose()
  }
})

test('the resting fans sweep aft and clear the floor through the transition to diving',()=>{
  for(const compact of [false,true]){
    const {points,pose,dispose}=swimmer(compact)
    const feet=[points('boot.-1'),points('boot.1')]
    for(const foot of feet){
      const box=foot()
      assert.ok(box.max.z<.2&&box.min.z<-.31,'trailing edge')
      assert.ok(box.getSize(new T.Vector3()).x<.225,'narrow fan')
    }
    for(const p of [{air:1,stance:'glide'} as const,{}]){
      for(let i=0;i<36;i++){
        pose(p)
        for(const foot of feet){
          const height=foot().min.y
          assert.ok(height>=-.005,'fin height '+height)
        }
      }
    }
    dispose()
  }
})
