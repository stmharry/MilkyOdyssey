import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Box3, SkinnedMesh, Vector3 } from 'three'
import { catArt } from '../src/art/companions/travelers.ts'
import { disposeTree } from '../src/art/mesh.ts'
import type { Pose } from '../src/art/hero.ts'

function feline(t:test.TestContext,compact:boolean) {
  const actor=catArt()
  t.after(()=>disposeTree(actor.root))
  actor.detail!(compact)
  const mesh=actor.root.getObjectByProperty('type','SkinnedMesh') as SkinnedMesh
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const world=(name:string)=>bone(name).getWorldPosition(new Vector3())
  const geometry=mesh.geometry
  const {start,count}=geometry.drawRange
  const drawn=new Set(geometry.index!.array.subarray(start,start+count))
  for(const [lo,hi] of geometry.userData.carry){
    for(let i=lo;i<hi;i++)drawn.delete(i)
  }
  const {skinIndex,skinWeight}=geometry.attributes
  const point=new Vector3()
  function part(name:string) {
    const id=mesh.skeleton.bones.indexOf(bone(name))
    const ids=[...drawn].filter(i=>
      (skinIndex.getX(i)===id&&skinWeight.getX(i)>.5)||
      (skinIndex.getY(i)===id&&skinWeight.getY(i)>.5))
    assert.ok(ids.length,name)
    return ()=>{
      const box=new Box3()
      for(const i of ids)box.expandByPoint(mesh.getVertexPosition(i,point))
      return box
    }
  }
  function pose(p:Pose={},frames=1) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    actor.root.updateMatrixWorld(true)
  }
  return {pose,part,bone,world,mesh,drawn}
}

test('the round belly sits between small planted paws and the face rises above the shoulders',t=>{
  for(const compact of [false,true]){
    const {part,world,pose}=feline(t,compact)
    pose({},24)
    const belly=part('body')(), crown=part('head')().max.y
    const width=belly.max.x-belly.min.x
    assert.ok(width>1.35&&belly.min.y>0&&belly.min.y<.15)
    assert.ok(world('blink.1').distanceTo(world('blink.-1'))>.45)
    for(const s of [-1,1]){
      const eye=world('blink.'+s)
      const ear=part('point.'+s)()
      assert.ok(eye.y>belly.max.y+.2)
      assert.ok(ear.max.y>crown+.05&&ear.max.y<crown+.24)
      assert.ok(Math.max(Math.abs(ear.min.x),Math.abs(ear.max.x))<width*.36)
      const paw=part('hand.'+s)()
      assert.ok(paw.min.y>=0&&paw.min.y<.01)
      assert.ok(paw.max.x-paw.min.x<width*.26)
      for(const i of [-1,0,1]){
        const hook=part('hook.'+s+'.'+i)()
        assert.ok(paw.containsBox(hook))
      }
    }
  }
})

test('the bare golden back flows into the face through a shared band of skin',t=>{
  for(const compact of [false,true]){
    const {mesh,drawn,bone}=feline(t,compact)
    const {skinIndex,skinWeight,color,mark}=mesh.geometry.attributes
    const body=mesh.skeleton.bones.indexOf(bone('body'))
    const head=mesh.skeleton.bones.indexOf(bone('head'))
    let blended=0
    for(const i of drawn){
      if(skinIndex.getX(i)!==body||skinIndex.getY(i)!==head)continue
      if(skinWeight.getY(i)>.1&&skinWeight.getY(i)<.9)blended++
      const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
      assert.ok(r>.9&&g>.5&&b<.22&&r>g)
      assert.ok(!mark||mark.getX(i)>0)
    }
    assert.ok(blended>40)
  }
})

test('the eyes lead the reach, the tail gives it away and the cat freezes before retracting',t=>{
  const {part,bone,pose,world}=feline(t,false)
  const hand=part('hand.1'),hook=part('hook.1.0')
  const support=world('hand.-1')
  let glance=-1,tilt=-1,lunge=-1,startle=-1,recover=-1
  let tail=0
  for(let i=0;i<240;i++){
    pose()
    const reach=world('hand.1').z
    assert.ok(world('hand.-1').distanceTo(support)<1e-6)
    if(glance<0&&bone('gaze.1').position.x>0)glance=i
    if(tilt<0&&bone('head').rotation.z<-.08)tilt=i
    if(lunge<0&&reach>1.65){
      lunge=i
      tail=world('plume').y
      assert.ok(hook().max.z>hand().max.z+.035)
      assert.ok(bone('blink.1').scale.y<1)
    }
    if(lunge>=0&&startle<0&&world('plume').y>tail+.32){
      startle=i
      assert.ok(reach>1.65)
      assert.ok(bone('blink.1').scale.y>1)
      assert.ok(bone('gaze.1').scale.x>1.08&&bone('gaze.1').scale.x<1.2)
    }
    if(startle>=0&&recover<0&&reach<1)recover=i
  }
  assert.ok(glance>=0&&tilt>glance&&lunge>tilt)
  assert.ok(startle-lunge>10&&recover-startle>15)
})

test('either striking paw reaches past the mouth and carries all three hooks',t=>{
  for(const compact of [false,true]){
    const {pose,part,world}=feline(t,compact)
    for(const s of [-1,1]){
      pose({punch:s},20)
      const paw=part('hand.'+s)()
      assert.ok(paw.min.z>world('mouth').z+.32)
      assert.ok(paw.min.z>part('hand.'+(-s))().max.z+.27)
      for(const i of [-1,0,1]){
        const hook=part('hook.'+s+'.'+i)()
        assert.ok(hook.max.z>paw.max.z)
        assert.ok(hook.intersectsBox(paw))
      }
    }
  }
})

test('bent forelegs clear the ground through the stretch and the running stride',t=>{
  const {part,pose}=feline(t,false)
  const arms=[part('foreleg.-1'),part('foreleg.1')]
  for(const p of [{},{speed:6}]){
    let floor=Infinity
    for(let i=0;i<125;i++){
      pose(p,2)
      for(const arm of arms)floor=Math.min(floor,arm().min.y)
    }
    assert.ok(floor>=0,'foreleg height '+floor)
  }
})

test('the belly clears the ground while lowering into a reach or attack',t=>{
  const {part,pose}=feline(t,false)
  const belly=part('body')
  for(const p of [{},{speed:6},{charge:1},{speed:6,slam:1},{punch:-1},{stance:'stun'}] as const){
    let floor=Infinity
    for(let i=0;i<80;i++){
      pose(p,3)
      floor=Math.min(floor,belly().min.y)
    }
    assert.ok(floor>=0,JSON.stringify(p)+' belly height '+floor)
  }
})
