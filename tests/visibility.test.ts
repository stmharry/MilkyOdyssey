import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { MeshBuilder } from '../src/art/mesh.ts'
import { clipPatches,PatchBuilder } from '../src/world/visibility.ts'

test('landscape clipping keeps border triangles, updates on change, and retains independent shadow cells',()=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-4, 1,1,-4, 1,0,-4,
    0,0,12, 1,1,12, 1,0,12,
    0,0,-12, 42,1,-12, 42,0,-12,
  ],3))
  g.setIndex([0,1,2,3,4,5,6,7,8])
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial())
  mesh.castShadow=true
  clipPatches(mesh,4)
  const camera=new T.PerspectiveCamera(60,1,.1,75)
  const shadow=new T.OrthographicCamera(-3,3,3,-3,1,23)
  shadow.lookAt(0,0,20);shadow.updateMatrixWorld()
  const drawn=()=>{
    const {start,count}=g.drawRange
    return Array.from(g.index!.array.slice(start,start+count))
  }
  const main=()=>mesh.onBeforeRender(null!,null!,camera,g,mesh.material,null!)
  main()
  assert.deepEqual(drawn(),[0,1,2,6,7,8])
  const stamp=g.index!.version
  main();assert.equal(g.index!.version,stamp)
  mesh.onBeforeShadow(null!,null!,camera,shadow,g,mesh.material,null!)
  assert.deepEqual(drawn(),[3,4,5])
  main();assert.deepEqual(drawn(),[0,1,2,6,7,8])
  camera.lookAt(0,0,5);camera.updateMatrixWorld()
  main();assert.deepEqual(drawn(),[3,4,5])
  camera.lookAt(0,3,0);camera.updateMatrixWorld()
  main();assert.deepEqual(drawn(),[])
})
test('a whole object can change detail and still cast its correct shadow, even outside the main view',()=>{
  const m=new MeshBuilder()
  const patches=new PatchBuilder(m,5)
  for(const z of [-22,6]){
    const start=m.positions.length/3
    m.box([0,0,z],[10,1,1],0xcca465)
    patches.add(0,z,[start,start+1,start+2])
  }
  const obj=patches.finish(m.mesh(new T.MeshBasicMaterial()),()=>10)
  const eye=new T.PerspectiveCamera(62,1,.1,43)
  const sun=new T.OrthographicCamera(-20,20,20,-20,.1,86)
  sun.position.z=32;sun.updateMatrixWorld()
  const geo=obj.geometry
  const main=()=>obj.onBeforeRender(null!,null!,eye,geo,obj.material,null!)
  const shadow=()=>obj.onBeforeShadow(null!,null!,eye,sun,geo,obj.material,null!)
  shadow()
  assert.deepEqual(geo.drawRange,{start:72,count:3+36})
  main()
  assert.deepEqual(geo.drawRange,{start:0,count:3})
  eye.position.z=-15;eye.updateMatrixWorld()
  main()
  assert.equal(geo.drawRange.count,36)
  shadow()
  assert.equal(geo.drawRange.count,36+3)
  const stamp=geo.index!.version
  main();shadow()
  assert.equal(geo.index!.version,stamp)
})
