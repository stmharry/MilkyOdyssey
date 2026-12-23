import test from 'node:test'
import {strict as assert} from 'node:assert'
import {Box3, Mesh, SkinnedMesh, Vector3} from 'three'
import {soyArt} from '../src/art/companions/brewers.ts'
import type {Pose} from '../src/art/hero.ts'
import {disposeTree} from '../src/art/mesh.ts'

function herbalist(compact:boolean) {
  const actor=soyArt()
  actor.detail!(compact)
  const meshes:Mesh[]=[]
  actor.root.traverse(m=>{if(m instanceof Mesh)meshes.push(m)})
  assert.equal(meshes.length,1)
  const mesh=meshes[0]
  assert.ok(mesh instanceof SkinnedMesh)
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const point=(name:string)=>bone(name).getWorldPosition(new Vector3())
  const geometry=mesh.geometry
  const {start,count}=geometry.drawRange
  const drawn=new Set<number>(geometry.index!.array.subarray(start,start+count))
  const carry:[number,number][]=geometry.userData.carry
  const bare:number[]=[],props:number[]=[]
  for(const i of drawn){
    const carried=carry.some(([lo,hi])=>i>=lo&&i<hi)
    if(carried)props.push(i)
    else bare.push(i)
  }
  const bounds=(name:string,vertices=bare)=>{
    const box=new Box3(),v=new Vector3()
    const index=mesh.skeleton.bones.indexOf(bone(name))
    for(const i of vertices)if(geometry.attributes.skinIndex.getX(i)===index){
      box.expandByPoint(mesh.getVertexPosition(i,v))
    }
    assert.ok(!box.isEmpty(),name)
    return box
  }
  function pose(p:Pose) {
    actor.animate(.2,p)
    actor.root.updateMatrixWorld(true)
  }
  return {pose,point,bone,bounds,dish:()=>bounds('hand.1',props),root:actor.root}
}

test('豆奶 still balances an invisible dish on a broad, upturned hand',()=>{
  for(const compact of [false,true]){
    const {pose,point,bounds,dish,root}=herbalist(compact)
    pose({})
    const belly=bounds('body'),hair=bounds('bob')
    assert.ok(belly.max.x-belly.min.x>hair.max.x-hair.min.x)
    assert.ok(belly.min.y<point('boot.1').y+.13)
    assert.ok(hair.min.y<point('mouth').y)
    for(const p of [{},{speed:6},{speed:6},{charge:1},{air:1},{swing:1},{slam:1}]){
      pose(p)
      const hand=point('hand.1'),crook=point('elbow.1'),glove=bounds('hand.1')
      assert.ok(hand.z-crook.z>.31&&hand.y-crook.y>.11)
      assert.ok(glove.max.y-hand.y>.135&&glove.min.y<hand.y-.055)
      assert.ok(glove.max.x-hand.x>.21&&glove.max.z-hand.z>.21)
      assert.ok(glove.min.x>bounds('body').max.x)
      const bowl=dish(),center=bowl.getCenter(new Vector3())
      assert.ok(Math.hypot(center.x-hand.x,center.z-hand.z)<.01)
      assert.ok(hand.y<bowl.min.y&&bowl.min.y<glove.max.y)
    }
    disposeTree(root)
  }
})

test('豆奶 glances down before banking past the boot, then holds the stare through the cast',()=>{
  for(const compact of [false,true]){
    const {pose,point,bone,bounds,root}=herbalist(compact)
    pose({charge:1})
    const glance=bone('gaze.1').position.clone()
    const foot=point('boot.1')
    for(const p of [{punch:1},{swing:-1},{slam:1},{speed:6,slam:1}]){
      pose(p)
      const eyeLine=point('blink.1').sub(point('blink.-1')).normalize()
      assert.ok(Math.abs(eyeLine.y)<.16)
      assert.ok(point('head').x>foot.x+.32)
      assert.ok(glance.x>bone('gaze.1').position.x+.03)
      assert.ok(glance.y<bone('gaze.1').position.y-.017)
      assert.ok(bounds('body').min.y>0)
      if(!p.speed)assert.ok(point('boot.1').distanceTo(foot)<.001)
    }
    disposeTree(root)
  }
})
