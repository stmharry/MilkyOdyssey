import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Box3, SkinnedMesh, Vector3 } from 'three'
import { catArt } from '../src/art/companions/travelers.ts'
import { disposeTree } from '../src/art/mesh.ts'
import type { Pose } from '../src/art/hero.ts'

function tabby(t:test.TestContext,compact:boolean) {
  const actor=catArt()
  t.after(()=>disposeTree(actor.root))
  actor.detail!(compact)
  const mesh=actor.root.getObjectByProperty('type','SkinnedMesh') as SkinnedMesh
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const world=(name:string)=>bone(name).getWorldPosition(new Vector3())
  const geometry=mesh.geometry
  const {start,count}=geometry.drawRange
  const drawn=new Set(geometry.index!.array.subarray(start,start+count))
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
  return {pose,part,bone,world}
}

test('the tabby stalks below its high back, ears up and hooks hidden inside the toes',t=>{
  for(const compact of [false,true]){
    const {part,world,pose}=tabby(t,compact)
    pose({},24)
    const back=part('body')().max.y
    for(const s of [-1,1]){
      const eye=world('blink.'+s)
      assert.ok(back>eye.y+.29)
      assert.ok(part('point.'+s)().max.y>back)
      const paw=part('hand.'+s)()
      assert.ok(paw.min.y>=0&&paw.min.y<.01)
      assert.ok(paw.max.x-paw.min.x>.46)
      for(const i of [-1,0,1]){
        const hook=part('hook.'+s+'.'+i)()
        assert.ok(paw.containsBox(hook))
      }
    }
  }
})

test('the eyes lead the reach, the tail gives it away and the cat freezes before retracting',t=>{
  const {part,bone,pose,world}=tabby(t,false)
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
    if(startle<0&&bone('gaze.1').scale.x>2){
      startle=i
      assert.ok(reach>1.65)
      assert.ok(world('plume').y>tail+.32)
      assert.ok(bone('blink.1').scale.y>1.4)
    }
    if(startle>=0&&recover<0&&reach<1)recover=i
  }
  assert.ok(glance>=0&&tilt>glance&&lunge>tilt)
  assert.ok(startle-lunge>10&&recover-startle>15)
})

test('either striking paw reaches past the muzzle and carries all three hooks',t=>{
  for(const compact of [false,true]){
    const {pose,part,world}=tabby(t,compact)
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
  const {part,pose}=tabby(t,false)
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
