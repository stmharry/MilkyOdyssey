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

test('the crest dwarfs the deadpan face and both pupils and the smile remain exposed',()=>{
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
    const smile=visible('wattle')
    assert.ok(smile.x>6*smile.y&&smile.z<.065)
    const crown=bounds('comb').getSize(new Vector3())
    for(const s of [-1,1]){
      const pupil=visible('gaze.'+s)
      assert.ok(crown.y>7*pupil.y)
    }
    pose(1,{mouth:1})
    assert.ok(visible('wattle').y>smile.y*1.8)
  }
  disposeTree(actor.root)
})

test('a glance leads the weight shift, then a held high step and a quick plant',()=>{
  const {actor,joint,world,pose}=bird()
  pose(1,{mouth:1})
  const rest=world('boot.1'), support=world('boot.-1')
  const pupil=joint('gaze.1').position.x
  let look=-1,lean=-1,lift=-1,last=-1,plant=-1
  for(let frame=0;frame<136;frame++){
    pose(1)
    assert.ok(world('boot.-1').distanceTo(support)<.001)
    if(look<0&&joint('gaze.1').position.x<pupil-.015)look=frame
    if(lean<0&&world('body').x<-.07)lean=frame
    const step=world('boot.1').sub(rest)
    if(step.y>.13&&step.z>.1){
      if(lift<0)lift=frame
      last=frame
    }
    if(lift>=0&&plant<0&&step.length()<.005)plant=frame
  }
  assert.ok(look>=0&&lean>look&&lift>lean)
  assert.ok(last-lift>=18&&plant>last&&plant-last<9)
  assert.ok(Math.abs(world('body').x)<.001)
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
