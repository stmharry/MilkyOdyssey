import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Box3, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { beanArt } from '../src/art/companions/grove.ts'
import type { Pose } from '../src/art/hero.ts'
import { disposeTree } from '../src/art/mesh.ts'

function study(compact=false){
  const actor=beanArt()
  actor.detail!(compact)
  const {root}=actor
  const mesh=root.getObjectByProperty('isSkinnedMesh',true)
  assert.ok(mesh instanceof SkinnedMesh)
  const g=mesh.geometry, {start,count}=g.drawRange
  const carry:[number,number][]=g.userData.carry
  const part=(i:number)=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
  const gear=(i:number)=>carry.some(([lo,hi])=>i>=lo&&i<hi)
  const drawn=[...new Set<number>(g.index!.array.subarray(start,start+count))]
  const joint=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const world=(name:string)=>joint(name).getWorldPosition(new Vector3())
  const point=(i:number)=>mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
  function pose(p:Pose={},frames=1){
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    root.updateMatrixWorld(true)
  }
  pose({},0)
  return {root,mesh,drawn,part,gear,joint,world,point,pose}
}

test('the bare shell has unequal lobes and widely spaced, exposed ink eyes at both detail levels',()=>{
  for(const compact of [false,true]){
    const {root,mesh,drawn,part,gear,joint,world,point,pose}=study(compact)
    const body=joint('body')
    const bare=drawn.filter(i=>!gear(i))
    const shell=bare.filter(i=>part(i)==='body').map(i=>body.worldToLocal(point(i)))
    const box=new Box3().setFromPoints(shell).getSize(new Vector3())
    const top=(lo:number,hi:number)=>Math.max(...shell.filter(p=>lo<p.x&&p.x<hi).map(p=>p.y))
    const left=top(-.6,-.18),right=top(.1,.6),notch=top(-.1,-.05)
    assert.ok(box.x>1.3*box.y)
    assert.ok(right>left+.025&&left>notch+.018)
    const span=world('gaze.1').distanceTo(world('gaze.-1'))
    assert.ok(span>.45*box.x)
    for(const s of [-1,1]){
      const dots=bare.filter(i=>part(i)==='gaze.'+s).map(i=>body.worldToLocal(point(i)))
      const size=new Box3().setFromPoints(dots).getSize(new Vector3())
      assert.ok(size.x<span/5&&size.y>.085&&size.z<.079)
    }
    const ray=new Raycaster()
    for(const p of [{},{charge:1},{punch:1},{speed:6},{roll:.5}]){
      pose(p,12)
      const front=new Vector3(0,0,1).transformDirection(body.matrixWorld)
      for(const s of [-1,1]){
        const id='gaze.'+s
        ray.set(world(id).addScaledVector(front,3),front.clone().negate())
        const hit=ray.intersectObject(mesh)[0].face!.a
        assert.ok(!gear(hit))
        assert.equal(part(hit),id)
      }
    }
    disposeTree(root)
  }
})

test('the eyes dart before the body tips and the smile stiffens for the roll',()=>{
  const {root,joint,pose}=study()
  let glance=-1,tip=-1
  for(let frame=0;frame<240;frame++){
    pose()
    if(glance<0&&joint('gaze.1').position.y>.014)glance=frame
    if(tip<0&&joint('body').rotation.x<-.12)tip=frame
  }
  assert.ok(glance>=0&&tip-glance>7&&tip-glance<28)
  const mouth=joint('mouth'),rest=mouth.position.y
  pose({mouth:1})
  assert.ok(joint('lip').position.y<-.06)
  pose({roll:.5})
  assert.ok(mouth.position.y>rest+.04&&joint('lip').position.y===0)
  assert.ok(joint('brow.1').rotation.z>.25&&joint('brow.-1').rotation.z<-.25)
  pose({roll:1})
  assert.equal(mouth.position.y,rest)
  disposeTree(root)
})

test('fast alternating footfalls keep one bare sole planted under a nearly still body',()=>{
  const {root,drawn,part,gear,point,world,pose}=study()
  const feet=[-1,1].map(s=>{
    const foot=drawn.filter(i=>part(i)==='boot.'+s)
    const sole=foot.filter(i=>!gear(i))
    assert.ok(sole.length&&foot.length>sole.length)
    return sole
  })
  const run={speed:6}
  pose(run,40)
  let previous=-1,steps=0
  const heights:number[]=[]
  for(let i=0;i<60;i++){
    pose(run)
    heights.push(world('body').y)
    const floor=feet.map(sole=>Math.min(...sole.map(j=>point(j).y)))
    assert.ok(Math.abs(Math.min(...floor))<.001)
    const lifted=floor.findIndex(y=>y>.016)
    if(lifted>=0&&lifted!==previous){
      previous=lifted
      steps++
    }
  }
  assert.ok(steps>=7&&steps<=9)
  assert.ok(Math.max(...heights)-Math.min(...heights)<.04)
  // No toe or outboard wheel should dip below the floor as the kick opens.
  const skates=drawn.filter(i=>part(i).startsWith('boot.'))
  for(let i=0;i<18;i++){
    pose({...run,air:1,stance:'glide'})
    assert.ok(skates.every(j=>point(j).y>=0))
  }
  assert.ok(world('boot.1').z-world('boot.-1').z>.4)
  disposeTree(root)
})
