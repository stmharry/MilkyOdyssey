import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { eggArt } from '../src/art/companions/egg.ts'
import type { Pose } from '../src/art/hero.ts'
import { disposeTree } from '../src/art/mesh.ts'

function study(){
  const actor=eggArt(), {root}=actor
  const mesh=root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
  const body=root.getObjectByName('body')
  assert.ok(body instanceof T.Bone)
  function pose(p:Pose,dt=1/60){
    actor.animate(dt,p)
    root.updateMatrixWorld(true)
  }
  pose({},0)
  return {actor,root,mesh,body,pose}
}

test('奶蛋 has a low broad belly, one rigid skin and an empty weapon socket',()=>{
  const {root,mesh,body}=study()
  assert.equal(root.getObjectByName('hand.-1')!.parent,body)
  assert.deepEqual(mesh.geometry.userData.carry,[])
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const joint=mesh.skeleton.bones.indexOf(body)
  let widest=0, waist=0, height=0, base=0
  for(let i=0;i<position.count;i++){
    assert.equal(skinIndex.getX(i),joint)
    assert.equal(skinWeight.getX(i),1)
    const x=Math.abs(position.getX(i)), y=position.getY(i)
    if(x>widest){widest=x;waist=y}
    if(y===0)base=Math.max(base,x)
    height=Math.max(height,y)
  }
  assert.ok(base>.19 && waist/height<.4)
  assert.ok(2*widest/height>.85 && 2*widest/height<.91)
  disposeTree(root)
})

test('both detail levels keep the green stare, black pupils and thin smile visible through speech and strikes',()=>{
  const {actor,root,mesh,body,pose}=study()
  const ray=new T.Raycaster()
  // Probe in body space, including after the egg has lunged and turned.
  function at(x:number,y:number){
    const origin=body.localToWorld(new T.Vector3(x,y-.47,2))
    ray.set(origin,new T.Vector3(0,0,-1).transformDirection(body.matrixWorld))
    const hit=ray.intersectObject(mesh)[0]
    assert.ok(hit?.face)
    const {a,b,c}=hit.face
    const color=new T.Color(0)
    for(const i of [a,b,c])color.add(new T.Color().fromBufferAttribute(mesh.geometry.attributes.color,i))
    return color.multiplyScalar(1/3)
  }
  for(const compact of [false,true]){
    actor.detail!(compact)
    assert.ok(mesh.geometry.drawRange.count/3<=(compact?3200:6000))
    for(const p of [{},{stance:'talk',mouth:1},{glance:1},{punch:-1},{swing:1},{slam:1}] as Pose[]){
      pose(p,.45)
      for(const s of [-1,1]){
        const pupil=at(s*.231,1.303), iris=at(s*.163,1.31)
        assert.ok(Math.max(pupil.r,pupil.g,pupil.b)<.01)
        assert.ok(iris.g>iris.r && iris.g>iris.b && iris.g>.1)
        assert.ok(at(s*.1,1.166).g<.12)
      }
      assert.ok(at(0,1.158).g<.12)
      assert.ok(at(0,1.135).g>.2 && at(0,1.19).g>.2)
    }
  }
  disposeTree(root)
})

test('奶蛋 waits a beat and barely wobbles once, even if speech continues',()=>{
  const {root,body,pose}=study()
  pose({mouth:1})
  pose({mouth:.1},.25)
  assert.equal(body.rotation.z,0)
  pose({mouth:1},.24)
  assert.ok(body.rotation.z>.01 && body.rotation.z<.02)
  for(let i=0;i<90;i++)pose({stance:'talk'})
  assert.equal(body.rotation.z,0)
  pose({glance:1})
  assert.ok(body.rotation.z>.02 && body.rotation.z<.04)
  pose({})
  assert.equal(body.rotation.z,0)
  disposeTree(root)
})

test('奶蛋 slides between short skips, springs into a hit and dodges upright along the heading',()=>{
  const {root,mesh,body,pose}=study()
  const floor=()=>new T.Box3().setFromObject(mesh,true).min.y
  let peak=0, grounded=0
  for(let i=0;i<60;i++){
    pose({speed:6})
    const y=floor()
    assert.ok(y>=-1e-5)
    if(y<.001)grounded++
    peak=Math.max(y,peak)
  }
  assert.ok(peak>.04 && peak<.07 && grounded>20)
  pose({charge:1},.8)
  assert.ok(body.position.z<0 && floor()>=-1e-5)
  pose({punch:1})
  assert.ok(body.position.z>.15 && body.rotation.x>.18 && floor()>.03)
  for(const s of [-1,1]){
    root.rotation.y=s*Math.PI/2
    pose({roll:.5})
    const crown=body.localToWorld(new T.Vector3(0,1.15,0))
    assert.ok(crown.y>1.55 && s*crown.x>.24 && Math.abs(crown.z)<.001)
    assert.ok(floor()>.06 && floor()<.09)
  }
  pose({},1)
  assert.ok(Math.abs(floor())<.001)
  disposeTree(root)
})
