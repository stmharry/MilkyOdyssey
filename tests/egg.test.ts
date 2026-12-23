import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { eggArt } from '../src/art/companions/egg.ts'
import { disposeTree } from '../src/art/mesh.ts'
import { articulation } from '../src/engine/voice.ts'

test('奶蛋 holds one gesture through both vowels and settles while the line remains',()=>{
  const actor=eggArt()
  const bone=(name:string)=>actor.root.getObjectByName(name)!
  const sample=()=>({
    palm:Math.abs(bone('hand.-1').rotation.z),
    brow:bone('brow.-1').position.y-bone('brow.1').position.y,
    jaw:bone('mouth').scale.y,
  })
  const rest=sample()
  let time=0
  const at=(age:number)=>{
    actor.animate(age-time,{mouth:articulation(age,'egg')})
    time=age
    return sample()
  }
  const first=at(.05), gap=at(.135), second=at(.23), pause=at(.38)
  assert.ok(first.jaw>gap.jaw && second.jaw>gap.jaw)
  assert.ok(gap.palm>rest.palm && second.palm>=gap.palm)
  assert.ok(pause.brow>rest.brow && pause.palm>=second.palm && pause.jaw===rest.jaw)
  assert.deepEqual(at(1),rest)
  disposeTree(actor.root)
})

test('奶蛋 closes both lids over the gaze from either side at both detail levels',()=>{
  const actor=eggArt(), {root}=actor
  const mesh=root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
  const bone=(name:string)=>root.getObjectByName(name)!
  const ray=new T.Raycaster()
  function check(closed:boolean) {
    root.updateMatrixWorld(true)
    for (const compact of [false,true]) {
      actor.detail!(compact)
      for (const s of [-1,1]) for (const angle of [-.5,.5]) {
        const lid=bone('blink.'+s)
        const target=lid.localToWorld(new T.Vector3(0,0,.02))
        const view=new T.Vector3(angle,0,1).transformDirection(bone('body').matrixWorld)
        ray.set(target.addScaledVector(view,2),view.negate())
        const hit=ray.intersectObject(mesh)[0]
        const index=mesh.geometry.attributes.skinIndex.getX(hit.face!.a)
        assert.equal(mesh.skeleton.bones[index].name,(closed?'blink.':'gaze.')+s)
      }
    }
  }
  check(false)
  for(let i=0;i<360 && bone('blink.1').scale.y>.1;i++) actor.animate(1/60,{})
  check(true)
  actor.animate(.3,{})
  check(false)
  disposeTree(root)
})
