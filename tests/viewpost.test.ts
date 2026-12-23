import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {disposeTree} from '../src/art/mesh.ts'
import {viewPost} from '../src/art/viewpost.ts'

test('the offset glass and both edges of its brass lip face the panorama (+Z)',()=>{
  const {root}=viewPost(0)
  root.updateMatrixWorld()
  function sample(x:number){
    const ray=new T.Raycaster(new T.Vector3(x,.959,1),new T.Vector3(0,0,-1))
    const hit=ray.intersectObject(root)[0]
    assert.ok(hit.face && hit.face.normal.z>.9 && hit.object instanceof T.Mesh)
    const color=new T.Color().fromBufferAttribute(hit.object.geometry.getAttribute('color'),hit.face.a)
    return {z:hit.point.z,color}
  }
  const glass=sample(-.06)
  assert.ok(glass.z>.4 && glass.color.b>glass.color.r)
  for(const x of [-.23,.105]){
    const rim=sample(x)
    assert.ok(rim.z>.37 && rim.z<glass.z)
    assert.ok(rim.color.r>rim.color.g && rim.color.g>rim.color.b)
  }
  disposeTree(root)
})

test('all seven posts fit the scene budget and the completion signal is reversible',()=>{
  const skies=new Set<number>()
  for(let region=0;region<7;region++){
    const {root,update}=viewPost(region)
    const meshes:T.Mesh[]=[]
    root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)})
    const star=meshes.find(m=>!m.visible)
    assert.ok(star && star.position.y>1.25)
    assert.ok(meshes.every(m=>!m.castShadow && !Array.isArray(m.material)))
    assert.ok(meshes.length<=6 && meshes.reduce((sum,m)=>sum+m.geometry.index!.count/3,0)<4000)
    for(const [t,done] of [[0,false],[1,true],[1e6,false]] as const){
      update(t,done)
      root.updateMatrixWorld()
      assert.equal(star.visible,done)
      root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
      const size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3())
      assert.ok(size.x<.97 && size.y>1.3 && size.y<1.47 && size.z<.92)
    }
    const ray=new T.Raycaster(new T.Vector3(-.1,1.06,-1),new T.Vector3(0,0,1))
    const hit=ray.intersectObject(root)[0]
    assert.ok(hit.face && hit.object instanceof T.Mesh && hit.point.z<-.3)
    const colors=hit.object.geometry.getAttribute('color')
    const sky=new T.Color(0)
    for(const i of [hit.face.a,hit.face.b,hit.face.c])sky.add(new T.Color().fromBufferAttribute(colors,i))
    skies.add(sky.multiplyScalar(1/3).getHex())
    disposeTree(root)
  }
  assert.equal(skies.size,7)
})

test('disposeTree releases even the dormant signal and shadow and detaches the post',()=>{
  const {root}=viewPost(0)
  new T.Group().add(root)
  const resources=new Set<T.Material|T.BufferGeometry>()
  root.traverse(o=>{
    if(o instanceof T.Mesh){
      resources.add(o.geometry)
      resources.add(o.material)
    }
  })
  for(const item of resources)item.addEventListener('dispose',()=>resources.delete(item))
  disposeTree(root)
  assert.equal(resources.size,0)
  assert.equal(root.parent,null)
})
