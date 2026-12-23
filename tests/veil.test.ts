import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {veilArt} from '../src/art/companions/grove.ts'
import {disposeTree} from '../src/art/mesh.ts'
import type {Pose} from '../src/art/hero.ts'

function study(){
  const actor=veilArt(), {root}=actor
  const joint=(name:string)=>root.getObjectByName(name)!
  const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  function pose(p:Pose,dt=1/60){
    actor.animate(dt,p)
    root.updateMatrixWorld(true)
  }
  return {actor,root,joint,mesh,pose}
}

test('the same milk skin spans the lifted corner, neck and trailing hem at both detail levels',()=>{
  const {actor,root,mesh,joint,pose}=study()
  const g=mesh.geometry, {skinIndex,skinWeight,position,color}=g.attributes
  const id=(name:string)=>mesh.skeleton.bones.indexOf(joint(name) as T.Bone)
  for(const compact of [false,true]){
    actor.detail!(compact)
    const {start,count}=g.drawRange
    const links=new Map<number,number[]>()
    for(let i=start;i<start+count;i+=3)for(let k=0;k<3;k++){
      const a=g.index!.getX(i+k),b=g.index!.getX(i+(k+1)%3)
      if(!links.has(a))links.set(a,[])
      links.get(a)!.push(b)
    }
    const corner=[...links.keys()].find(i=>skinIndex.getY(i)===id('curl')&&skinWeight.getY(i)>.95)
    assert.ok(corner!==undefined)
    const sheet=new Set([corner])
    for(const i of sheet)for(const other of links.get(i)!)sheet.add(other)
    assert.ok([...sheet].some(i=>position.getY(i)<.6&&skinIndex.getY(i)===id('selvedge')&&skinWeight.getY(i)>.85))

    // Probe the actual first surface, including the former dark collar seam.
    const body=joint('body'), ray=new T.Raycaster()
    for(const p of [{},{speed:6,look:.6},{charge:1},{punch:1}]){
      pose(p,.25)
      for(const z of [-1,1])for(const x of [-.18,0,.18])for(const y of [.64,.69,.74]){
        const origin=body.localToWorld(new T.Vector3(x,y,2*z))
        ray.set(origin,new T.Vector3(0,0,-z).transformDirection(body.matrixWorld))
        const hit=ray.intersectObject(mesh)[0]?.face
        assert.ok(hit&&sheet.has(hit.a)&&color.getX(hit.a)>.9,JSON.stringify({compact,p,x,y,z}))
      }
    }
  }
  disposeTree(root)
})

test('a gust lifts the hem before the side-eye, flinch and delayed recovery',()=>{
  const {root,joint,pose}=study()
  const frame=()=>{
    pose({})
    return {
      hem:joint('selvedge').rotation.z, curl:joint('curl').rotation.z,
      glance:joint('gaze.1').position.x, eye:joint('blink.1').scale.y,
      mouth:joint('mouth').scale.y, arm:joint('arm.-1').rotation.z,
    }
  }
  const frames=Array.from({length:360},frame)
  const gust=frames.findIndex((f,i)=>i>0&&frames[i-1].hem>=-.2&&f.hem<-.2)
  assert.ok(gust>0)
  const glance=frames.findIndex((f,i)=>i>gust&&f.glance<-.045)
  const jump=frames.findIndex((f,i)=>i>gust&&f.mouth>4)
  assert.ok(glance>gust+4&&jump>glance+5&&jump<gust+28)
  assert.ok(frames[glance].eye<1&&frames[glance].curl<-.36)
  const hold=frames[jump+16]
  assert.ok(hold.eye>1.5&&hold.mouth>4&&hold.arm<-.32)
  assert.ok(Math.abs(hold.hem)<.02&&hold.curl>.3)
  const rest=frames[jump+55]
  assert.ok(rest.eye<1&&rest.mouth===1&&rest.glance>-.02&&rest.arm>-.12)
  pose({charge:1},0)
  const squint=joint('blink.1').scale.y
  pose({punch:1},0)
  assert.ok(joint('blink.1').scale.y>squint+1&&joint('mouth').scale.y>4)
  disposeTree(root)
})
