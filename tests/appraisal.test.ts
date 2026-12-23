import { strict as assert } from 'node:assert'
import test from 'node:test'
import { SkinnedMesh, Vector3 } from 'three'
import { mouseArt } from '../src/art/companions/travelers.ts'
import type { Pose } from '../src/art/hero.ts'

function appraiser() {
  const actor=mouseArt()
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true)
  assert.ok(mesh instanceof SkinnedMesh)
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const {position,skinIndex,color}=mesh.geometry.attributes
  const props=new Uint8Array(position.count)
  for(const [lo,hi] of mesh.geometry.userData.carry)props.fill(1,lo,hi)
  const bare=Array.from(props.keys()).filter(i=>!props[i])
  const part=(name:string)=>{
    const index=mesh.skeleton.bones.indexOf(bone(name))
    return bare.filter(i=>skinIndex.getX(i)===index||skinIndex.getY(i)===index)
  }
  // The peach lining and pale lip, excluding the golden hinge and back.
  const cup=(s:number)=>part('fan.'+s).filter(i=>
    color.getZ(i)>.07)
  const ears=[cup(-1),cup(1)]
  for(const ids of ears)assert.ok(ids.length>60)
  const point=(i:number)=>mesh.getVertexPosition(i,new Vector3())
  function pose(p:Pose,frames:number) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    actor.root.updateMatrixWorld(true)
  }
  return {pose,bone,part,point,ears}
}

test('the moving ear cups and their lips stay outside the skull',()=>{
  const {pose,bone,part,point,ears}=appraiser()
  const skull=part('head')
  assert.ok(skull.length>100)
  // A plane between the two sets of vertices separates their triangles
  // too, including the longer chords in the reduced index buffer.
  const poses:[Pose,number][]=[
    [{},228],[{stance:'talk'},228],[{speed:6},54],[{speed:6,punch:1},54],
    [{air:1,stance:'glide'},54],[{charge:1},54],[{swing:-1},54],
  ]
  for(const [p,frames] of poses)for(let frame=0;frame<frames;frame+=3) {
    pose(p,3)
    const face=skull.map(point)
    ears.forEach((ids,j)=>{
      const ear=ids.map(point)
      const clear=[.35,.63,.93].some(a=>{
        const n=new Vector3((2*j-1)*Math.cos(a),Math.sin(a),0).transformDirection(bone('head').matrixWorld)
        const edge=Math.max(...face.map(v=>v.dot(n)))
        return ear.every(v=>v.dot(n)>edge+.01)
      })
      assert.ok(clear,`ear ${j} at frame ${frame} of ${JSON.stringify(p)}`)
    })
  }
})

test('two light waves with the lens low, then a long pause on both feet',()=>{
  const {pose,bone}=appraiser()
  const local=(name:string)=>bone('body').worldToLocal(bone(name).getWorldPosition(new Vector3()))
  let sweeps=0,pause=0,longest=0
  let outward=false
  for(let frame=0;frame<228;frame++) {
    pose({},1)
    const hand=local('hand.-1')
    assert.ok(local('hand.1').y<local('arm.1').y)
    assert.equal(bone('boot.-1').position.y,bone('boot.1').position.y)
    assert.ok(Math.abs(bone('head').getWorldPosition(new Vector3()).x)<.04)
    if(hand.y>local('arm.-1').y+.15) {
      if(hand.x<-.68)outward=true
      if(outward&&hand.x>-.61){sweeps++;outward=false}
    }
    pause=hand.y<.24 ? pause+1 : 0
    longest=Math.max(longest,pause)
  }
  assert.equal(sweeps,2)
  assert.ok(longest>80)
})

test('both eyes stay open through the greeting and blink together at rest',()=>{
  const {pose,bone,part,point}=appraiser()
  const eyes=[part('gaze.-1'),part('gaze.1')]
  const height=(ids:number[])=>{
    const ys=ids.map(i=>bone('head').worldToLocal(point(i)).y)
    return Math.max(...ys)-Math.min(...ys)
  }
  let blink=false
  for(let frame=0;frame<228;frame++) {
    pose({},1)
    const [left,right]=eyes.map(height)
    assert.ok(Math.abs(left-right)<.002)
    if(bone('hand.-1').getWorldPosition(new Vector3()).y>.95)assert.ok(left>.1)
    if(left<.03)blink=true
  }
  assert.ok(blink)
})

test('talking opens the middle of the smile with level corners below both eyes',()=>{
  const {pose,bone,part,point}=appraiser()
  const grin=part('mouth'),eyes=[...part('gaze.-1'),...part('gaze.1')]
  assert.ok(grin.length&&eyes.length)
  for(let frame=0;frame<228;frame+=3) {
    pose({stance:'talk',mouth:1},3)
    const up=new Vector3(0,1,0).transformDirection(bone('head').matrixWorld)
    const height=(i:number)=>point(i).dot(up)
    const lips=grin.map(i=>bone('head').worldToLocal(point(i)))
    const left=lips.reduce((a,b)=>a.x<b.x?a:b)
    const right=lips.reduce((a,b)=>a.x>b.x?a:b)
    assert.ok(Math.abs(left.y-right.y)<.002)
    const middle=lips.filter(v=>Math.abs(v.x)<.01).map(v=>v.y)
    assert.ok(middle.length&&Math.max(...middle)-Math.min(...middle)>.05)
    const gap=Math.min(...eyes.map(height))-Math.max(...grin.map(height))
    assert.ok(gap>0,`frame ${frame}, gap ${gap}`)
  }
})
