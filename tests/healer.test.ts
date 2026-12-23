import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {bottleArt} from '../src/art/companions/brewers.ts'
import {disposeTree} from '../src/art/mesh.ts'
import type {Pose} from '../src/art/hero.ts'

function keeper(compact:boolean) {
  const actor=bottleArt()
  actor.detail!(compact)
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const {geometry:g,skeleton}=mesh
  const bone=(name:string)=>skeleton.getBoneByName(name)!
  const body=bone('body')
  const point=(name:string)=>body.worldToLocal(bone(name).getWorldPosition(new T.Vector3()))
  const pose=(pose:Pose={})=>{
    actor.animate(1/60,pose)
    actor.root.updateMatrixWorld(true)
  }
  // Inspect only the triangles remaining in the bare study at this distance.
  const {start,count}=g.drawRange
  const gear:[number,number][]=g.userData.carry
  const bare=[...new Set(g.index!.array.subarray(start,start+count))]
    .filter(i=>!gear.some(([a,b])=>i>=a&&i<b))
  const part=(name:string)=>{
    const id=skeleton.bones.indexOf(bone(name))
    const ids=bare.filter(i=>g.attributes.skinIndex.getX(i)===id)
    assert.ok(ids.length,name)
    const local=body.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
    return ids.map(i=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(local))
  }
  pose()
  return {pose,point,bone,part,dispose:()=>disposeTree(actor.root)}
}

test('奶瓶 keeps a narrow top, folded sleeves and a small closed smile at both distances',()=>{
  for(const compact of [false,true]){
    const {pose,part,point,dispose}=keeper(compact)
    const shell=part('body'), hip=point('boot.1').y
    const width=(lo:number,hi:number)=>new T.Box3().setFromPoints(
      shell.filter(p=>p.y-hip>lo&&p.y-hip<hi)).getSize(new T.Vector3()).x
    const base=width(.36,.62), middle=width(1,1.1), neck=width(1.3,1.48)
    assert.ok(base>1&&middle<base*.75&&neck<base*.51&&neck<middle)
    const size=(name:string)=>new T.Box3().setFromPoints(part(name)).getSize(new T.Vector3())
    for(const s of [-1,1]){
      assert.ok(size('gaze.'+s).x<neck*.18)
      for(const segment of ['arm','elbow','hand']){
        assert.ok(part(segment+'.'+s).every(p=>Math.abs(p.x)<base*.5))
      }
    }
    const closed=size('mouth')
    assert.ok(closed.x<neck*.36&&closed.y<.04)
    pose({mouth:1})
    const open=size('mouth')
    assert.ok(open.y>closed.y*3&&open.x<closed.x*.75)
    dispose()
  }
})

test('the eyes drop first, both hands wait at the heart for two beats, then unfold to heal',()=>{
  const {pose,point,bone,dispose}=keeper(false)
  const heart=bone('pulse')
  const distance=(s:number)=>point('hand.'+s).distanceTo(point('pulse'))
  let glance=-1,first=-1,second=-1,release=-1
  const beats:number[]=[]
  let beating=false
  // The roster seeds the clock. Start on a fresh glance, even if the
  // first frame of a future lineup already has the hands raised.
  let ready=false
  for(let i=0;i<480&&release<0;i++){
    pose()
    if(glance<0){
      const gaze=bone('gaze.1').position.y
      if(gaze===0&&distance(1)>.3)ready=true
      if(!ready||gaze>-.025)continue
      glance=i
    }
    if(first<0&&distance(-1)<.16)first=i
    if(second<0&&distance(1)<.16)second=i
    if(second>=0&&release<0&&distance(-1)>.22)release=i
    if(heart.scale.x>1.16){
      if(!beating)beats.push(i)
      for(const s of [-1,1]){
        assert.ok(distance(s)<.135)
        assert.ok(point('hand.'+s).z>point('pulse').z-.02)
      }
    }
    beating=heart.scale.x>1.16
  }
  assert.ok(glance>=0&&first>glance+12&&second>first+3)
  assert.equal(beats.length,2)
  assert.ok(beats[0]>second&&beats[1]>beats[0]+24&&release>beats[1]+12)
  pose({charge:1})
  assert.ok(distance(-1)<.135&&distance(1)<.135)
  pose({slam:1})
  assert.ok(point('hand.-1').y>point('hand.1').y+.09)
  assert.ok(point('hand.1').x-point('hand.-1').x>1.55)
  dispose()
})
