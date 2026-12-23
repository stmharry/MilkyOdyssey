import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { MeshBuilder, disposeTree } from '../src/art/mesh.ts'
import { cascade } from '../src/world/cascade.ts'
import { Sprays } from '../src/world/leaves.ts'
import { noiseAtlas } from '../src/world/sky.ts'

function cataract(t:test.TestContext){
  // The pine atlas needs a browser canvas. Leave the cliff and both water
  // passes intact so rays can test the actual occlusion at the two lips.
  t.mock.method(Sprays.prototype,'finish',()=>new T.Group())
  const mirror=new MeshBuilder(),clock={value:0}
  const root=cascade(clock,mirror)
  t.after(()=>disposeTree(root))
  const mesh=(name:string)=>root.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  return {root,mirror,clock,fall:mesh('Spring cataract'),cliff:mesh('Upstream basalt'),spray:mesh('Drifting spray')}
}

test('both drops are visible from the rapids and the lower sheets meet the river',t=>{
  const {fall,cliff}=cataract(t)
  const p=fall.geometry.getAttribute('position'),sheet=fall.geometry.getAttribute('sheet')
  const eye=new T.Vector3(-40,1,-7),target=new T.Vector3(),ray=new T.Raycaster()
  const upper=new Set<number>(),lower=new Set<number>()
  for(let i=0;i<p.count;i++){
    if(sheet.getW(i)<1||sheet.getY(i)!==1)continue
    if(p.getY(i)>5)upper.add(sheet.getZ(i))
    else{
      assert.ok(p.getY(i)<-.025,'river trough exposes the bottom edge')
      lower.add(sheet.getZ(i))
    }
  }
  assert.equal(upper.size,1)
  assert.equal(lower.size,3)

  // Probe the main curtains through the centre and close to their lips.
  // Ignore the narrow jets as they are intentionally intermittent.
  for(const [x,y] of [[-49.1,3],[-50.4,5],[-53.2,10],[-54.2,12]]){
    let visible=0
    for(let z=-9.5;z<=-5;z+=.5){
      ray.set(eye,target.set(x,y,z).sub(eye).normalize())
      const first=ray.intersectObjects([fall,cliff]).find(hit=>hit.object===cliff||sheet.getW(hit.face!.a)>1)
      if(first?.object===fall)visible++
    }
    assert.ok(visible>=7,`rock obscures too much of the sheet at y=${y}`)
  }
})

test('the central ledge stays behind the seam between the two drops',t=>{
  const {fall,cliff}=cataract(t)
  const sheet=fall.geometry.getAttribute('sheet')
  const ray=new T.Raycaster(),p=new T.Vector3()
  for(const eye of [new T.Vector3(-38.5,1,-5.5),new T.Vector3(-40,1,-7)]){
    for(const y of [5.38,5.63,5.86,6.16]){
      for(const z of [-7.25,-7,-6.8,-6.55]){
        ray.set(eye,p.set(-51.69,y,z).sub(eye).normalize())
        const first=ray.intersectObjects([fall,cliff]).find(h=>h.object===cliff||sheet.getW(h.face!.a)>1)
        assert.ok(first?.object===fall,'exposed basalt at '+[y,z])
      }
    }
  }
})

test('the reflection keeps four simple strips from lip to landing',t=>{
  const {mirror}=cataract(t)
  const water=[]
  for(let i=0;i<mirror.colors.length;i+=3){
    if(mirror.colors[i+1]===1)water.push(mirror.positions.slice(i,i+3))
  }
  assert.equal(water.length,64)
  for(const [i,[x,y,z,width]] of [
    [-51.688,5.73,-7.36,5.9],[-47.745,-.258,-7.97,3.99],
    [-48.16,-.318,-4.87,2.39],[-48.441,-.21,-10.13,1.41],
  ].entries()){
    for(const side of [-1,1]){
      const edge=water[16*i+(side<0?13:14)]
      assert.ok(Math.hypot(edge[0]-x,edge[1]-y,edge[2]-z-side*.474*width)<1e-5)
    }
  }
})

test('both impacts have mist, foam and droplets within the mobile water budget',t=>{
  const {root,fall,cliff,spray,clock}=cataract(t)
  const centers=spray.geometry.getAttribute('position'),motion=spray.geometry.getAttribute('motion')
  const layers=[new Set<number>(),new Set<number>()]
  let area=0
  for(let i=0;i<centers.count;i+=4){
    layers[centers.getY(i)>5?1:0].add(motion.getW(i))
    area+=(2*motion.getY(i))**2
  }
  for(const impact of layers)assert.equal(impact.size,3)
  assert.ok(area<130,'excessive overlapping spray area')
  assert.equal(root.children.length,4)
  assert.equal(cliff.geometry.index!.count/3,7200)
  assert.ok((fall.geometry.index!.count+spray.geometry.index!.count)/3<=2080)
  assert.ok(fall.material.forceSinglePass)
  for(const {geometry:g,material:m} of [fall,spray]){
    assert.ok(m.transparent&&!m.depthWrite&&m.fog)
    assert.equal(m.uniforms.clock,clock)
    assert.equal(m.uniforms.atlas.value,noiseAtlas())
    assert.ok(m.uniforms.fogDensity)
    for(const attr of Object.values(g.attributes)){
      assert.equal(attr.count,g.getAttribute('position').count)
      assert.ok(attr.array.every(Number.isFinite))
    }
  }
})
