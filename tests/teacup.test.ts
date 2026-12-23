import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {teaArt} from '../src/art/companions/brewers.ts'
import type {Pose} from '../src/art/hero.ts'
import {disposeTree} from '../src/art/mesh.ts'

function cup(){
  const actor=teaArt()
  const skin=actor.root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const bone=(name:string)=>actor.root.getObjectByName(name)!
  const point=(name:string)=>bone(name).getWorldPosition(new T.Vector3())
  const pose=(motion:Pose={},dt=1/60)=>{
    actor.animate(dt,motion)
    actor.root.updateMatrixWorld(true)
  }
  function first(from:T.Vector3,to:T.Vector3){
    const ray=new T.Raycaster(from,to.clone().sub(from).normalize())
    const face=ray.intersectObject(skin)[0]?.face
    if(face)return skin.skeleton.bones[skin.geometry.attributes.skinIndex.getX(face.a)].name
  }
  return {actor,pose,point,bone,first}
}

test('奶茶 shows the brew at rest and leaves an open handle through the bow',()=>{
  const {actor,pose,point,bone,first}=cup()
  const local=(x:number,y:number,z:number)=>bone('body').localToWorld(new T.Vector3(x,y,z))
  const through=(x:number,y:number)=>first(local(x,y,3),local(x,y,0))
  for(const compact of [false,true]){
    actor.detail!(compact)
    pose()
    assert.equal(first(new T.Vector3(0,1.61,4.37),point('brew')),'brew')
    for(const slam of [0,.5,1]){
      pose({slam})
      assert.equal(through(.81,.67),undefined)
      assert.equal(through(.81,.95),'body')
      assert.equal(through(.81,.36),'body')
      assert.equal(through(1.04,.68),'body')
    }
  }
  disposeTree(actor.root)
})

test('奶茶 trades the lead between palms, then bows sideways over fixed boots',()=>{
  const {actor,pose,point}=cup()
  const offset=()=>point('hand.-1').sub(point('hand.1'))
  const feet=['boot.-1','boot.1'].map(point)
  const beats=[]
  for(let i=0;i<36;i++){
    pose({},1/20)
    beats.push(offset())
  }
  for(const s of [-1,1]){
    assert.ok(beats.some(delta=>s*delta.y<-.08&&s*delta.z>.12))
  }
  const start=point('brew')
  pose({charge:1})
  assert.ok(offset().length()<.34)
  pose({punch:1,swing:.23})
  const bow=point('brew').sub(start)
  assert.ok(bow.x<-.2&&bow.y<0)
  assert.ok(offset().x<-1.5&&offset().y>.25)
  for(const [i,name] of ['boot.-1','boot.1'].entries()){
    assert.ok(point(name).distanceTo(feet[i])<1e-5)
  }
  disposeTree(actor.root)
})
