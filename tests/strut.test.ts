import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Box3, Mesh, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { roosterArt } from '../src/art/companions/tide.ts'
import { disposeTree } from '../src/art/mesh.ts'
import type { Pose } from '../src/art/hero.ts'

function bird() {
  const actor=roosterArt()
  const meshes:Mesh[]=[]
  actor.root.traverse(o=>{if(o instanceof Mesh)meshes.push(o)})
  assert.equal(meshes.length,1)
  const mesh=meshes[0]
  assert.ok(mesh instanceof SkinnedMesh)
  const joint=(name:string)=>mesh.skeleton.getBoneByName(name)!
  const world=(name:string)=>joint(name).getWorldPosition(new Vector3())
  function pose(frames:number,p:Pose={}) {
    for(let i=0;i<frames;i++)actor.animate(1/60,p)
    actor.root.updateMatrixWorld(true)
  }
  return {actor,mesh,joint,world,pose}
}

test('the low bill opens under a level upper half and both round pupils stay exposed',()=>{
  const {actor,mesh,joint,pose}=bird()
  const g=mesh.geometry
  assert.deepEqual(g.userData.carry,[])
  const owner=(i:number)=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
  const head=joint('head')
  const ray=new Raycaster()
  for(const compact of [false,true]){
    actor.detail!(compact)
    const {start,count}=g.drawRange
    assert.ok(count/3<=(compact?6102:8816))
    const drawn=new Set<number>(g.index!.array.subarray(start,start+count))
    // Work in the turning head's frame and only sample the active LOD.
    function bounds(name:string) {
      const box=new Box3(),p=new Vector3()
      for(const i of drawn)if(owner(i)===name){
        mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld)
        box.expandByPoint(head.worldToLocal(p))
      }
      return box
    }
    function visible(name:string) {
      const box=bounds(name)
      const from=box.getCenter(new Vector3())
      from.z+=1
      ray.set(head.localToWorld(from),new Vector3(0,0,-1).transformDirection(head.matrixWorld))
      assert.equal(owner(ray.intersectObject(mesh)[0].face!.a),name)
      return box.getSize(new Vector3())
    }
    pose(26)
    // The upper bill is rigid on the head. The surrounding face blends
    // from body to head and has the body as its first skin index.
    const seam=visible('wattle'), upper=bounds('head'), lower=bounds('beak')
    assert.ok(seam.x>6*seam.y)
    assert.ok(upper.max.y-lower.min.y<seam.x*.45)
    const crown=bounds('comb').getSize(new Vector3())
    for(const s of [-1,1]){
      const pupil=visible('gaze.'+s), eye=bounds('blink.'+s).getSize(new Vector3())
      assert.ok(pupil.y>eye.y*.45&&pupil.y<eye.y*.65)
      assert.ok(crown.y>eye.y*2.6)
    }
    pose(1,{mouth:1})
    assert.ok(visible('wattle').y>seam.y*1.8)
    assert.ok(bounds('beak').min.y<lower.min.y-.015)
    assert.ok(Math.abs(bounds('head').max.y-upper.max.y)<1e-5)
  }
  disposeTree(actor.root)
})

test('the breast, folded wings and tall fan share warm golden plumage',()=>{
  const {actor,mesh}=bird()
  const {skinIndex,color,position}=mesh.geometry.attributes
  const fan=new Box3(),breast=new Box3(),point=new Vector3()
  for(let i=0;i<position.count;i++){
    const name=mesh.skeleton.bones[skinIndex.getX(i)].name
    if(!/^(body|train|(wing|primaries)\.-?1)$/.test(name))continue
    const red=color.getX(i), green=color.getY(i), blue=color.getZ(i)
    assert.ok(red>.8&&green>.28&&red>green&&green>4*blue,name)
    if(name==='body'||name==='train'){
      const box=name==='body'?breast:fan
      box.expandByPoint(point.fromBufferAttribute(position,i))
    }
  }
  assert.ok(breast.max.x-breast.min.x>1.3)
  assert.ok(fan.max.y>breast.max.y&&fan.min.z<breast.min.z-.7)
  disposeTree(actor.root)
})

test('a glance leads the high step, then the bird wobbles over two planted feet',()=>{
  const {actor,joint,world,pose}=bird()
  pose(1,{mouth:1})
  const rest=world('boot.1'), support=world('boot.-1')
  const pupil=joint('gaze.1').position.x
  let look=-1,lean=-1,lift=-1,last=-1,plant=-1
  let overshoot=false,rebound=false
  for(let frame=0;frame<136;frame++){
    pose(1)
    assert.ok(world('boot.-1').distanceTo(support)<.001)
    if(look<0&&joint('gaze.1').position.x<pupil-.015)look=frame
    if(lean<0&&world('body').x<-.07)lean=frame
    const step=world('boot.1').sub(rest)
    if(step.y>.16&&step.z>.3&&step.x>.13){
      if(lift<0)lift=frame
      last=frame
    }
    if(lift>=0&&plant<0&&step.length()<.005)plant=frame
    if(plant>=0){
      assert.ok(step.length()<.005)
      if(world('body').x>.025)overshoot=true
      if(overshoot&&world('body').x<-.02)rebound=true
    }
  }
  assert.ok(look>=0&&lean>look&&lift>lean)
  assert.ok(last-lift>=18&&plant>last&&plant-last<9)
  assert.ok(rebound&&Math.abs(world('body').x)<.001)
  disposeTree(actor.root)
})

test('speech eases the raised foot down and lets it rest before the next step',()=>{
  const {actor,world,pose}=bird()
  pose(1,{mouth:1})
  const rest=world('boot.1')
  pose(84)
  const height=world('boot.1').y
  pose(1,{mouth:1})
  const lowered=world('boot.1').y
  assert.ok(lowered<height&&lowered>rest.y+.06)
  pose(15)
  assert.ok(world('boot.1').distanceTo(rest)<.002)
  pose(45)
  assert.ok(world('boot.1').distanceTo(rest)<.002)
  disposeTree(actor.root)
})
