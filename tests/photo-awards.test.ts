import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {createActor} from '../src/game/souls.ts'
import {photoAwards} from '../src/game/awards/photo.ts'
import {field,direction} from '../src/photo/framing.ts'
import {subjects} from '../src/photo/subjects.ts'

function frame(role:'egg'|'dog'|'veil'|'frog'){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,844/390,.089,440)
  const actor=createActor(role),root=actor.root
  scene.add(root)
  const skin=root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
  function shoot(yaw=0,pitch=0,zoom=1,air=false){
    const target=new T.Vector3(0,.94,0)
    camera.position.copy(target).addScaledVector(direction(yaw,pitch),-4.28)
    camera.lookAt(target)
    camera.fov=field(zoom)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    scene.updateMatrixWorld(true)
    return subjects(scene,camera,air?root:undefined)
  }
  return {actor,scene,skin,root,shoot}
}

test('five short camera mishaps, each with its own objective',()=>{
  assert.equal(photoAwards.length,5)
  assert.equal(new Set(photoAwards.map(a=>a.id)).size,5)
  for(const a of photoAwards){
    assert.match(a.id,/^photo-[a-z]+$/)
    assert.equal(a.group,'play')
    assert.ok(a.title.length>=3&&a.title.length<=8&&a.clue.length<=24&&a.text.length<=32)
  }
  assert.equal(photoAwards.find(a=>a.id==='photo-back')?.title,'合照失敗')
})

test('use the live shell direction, size and framing, even for a small companion',()=>{
  const {actor,root,shoot}=frame('egg')
  for(const compact of [true,false]){
    actor.detail?.(compact)
    for(const scale of [1,.94,.6,.6*.94]){
      root.scale.setScalar(scale)
      assert.deepEqual(shoot(Math.PI,.25),['photo-back'])
      assert.deepEqual(shoot(0),[])
      assert.deepEqual(shoot(Math.PI/2),[])
      assert.deepEqual(shoot(Math.PI,1.3),[])
    }
  }
  root.scale.setScalar(1)
  actor.animate(.1,{look:Math.PI})
  assert.deepEqual(shoot(Math.PI),[])
  assert.deepEqual(shoot(),['photo-back'])
  root.position.x=7
  assert.deepEqual(shoot(),[])
  root.position.set(0,0,5)
  assert.deepEqual(shoot(),[])
  root.position.z=-16
  assert.deepEqual(shoot(),[])
})

test('hidden skins, a nearer party member and opaque scenery block the shot',()=>{
  const {root,skin,scene,shoot}=frame('egg')
  root.rotation.y=Math.PI
  root.visible=false
  assert.deepEqual(shoot(),[])
  root.visible=true
  skin.visible=false
  assert.deepEqual(shoot(),[])
  skin.visible=true
  skin.layers.set(2)
  assert.deepEqual(shoot(),[])
  skin.layers.set(0)
  const blocker=createActor('frog').root
  scene.add(blocker)
  blocker.position.z=1.6
  assert.deepEqual(shoot(),[])
  blocker.visible=false
  const wall=new T.Mesh(new T.BoxGeometry(1,1,.05),new T.MeshBasicMaterial())
  scene.add(wall)
  wall.position.set(0,.94,4)
  assert.deepEqual(shoot(),[])
  wall.position.z=4.8
  assert.deepEqual(shoot(),['photo-back'])
  wall.position.z=1
  wall.material.transparent=true
  wall.material.opacity=.1
  assert.deepEqual(shoot(),['photo-back'])
})

test('distinguish a grin close-up, cropped tailor, and airborne low angle',()=>{
  const dog=frame('dog')
  for(const scale of [1,.6]){
    dog.root.scale.setScalar(scale)
    assert.deepEqual(dog.shoot(),[])
    assert.deepEqual(dog.shoot(0,.25,2.28),['photo-teeth'])
    assert.deepEqual(dog.shoot(Math.PI,.25,2.28),[])
  }
  const veil=frame('veil')
  assert.deepEqual(veil.shoot(0,0,.7),[])
  assert.deepEqual(veil.shoot(0,0,1.23),['photo-neck'])
  assert.deepEqual(veil.shoot(0,0,3),[])
  const frog=frame('frog')
  assert.deepEqual(frog.shoot(0,-.34),[])
  assert.deepEqual(frog.shoot(0,.3,1,true),[])
  assert.deepEqual(frog.shoot(Math.PI,-.34,1,true),['photo-fall'])
})
