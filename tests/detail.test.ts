import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import type {Pose} from '../src/art/hero.ts'
import {roles} from '../src/game/roster.ts'
import {createActor} from '../src/game/souls.ts'
import {MeshBuilder,disposeTree} from '../src/art/mesh.ts'
import {terrainPatches} from '../src/world/terrain-detail.ts'
import {drawPatches} from '../src/world/visibility.ts'

function grid(count:number,flat=false){
  const m=new MeshBuilder(),layer:number[]=[]
  for(let z=0;z<=count;z++)for(let x=0;x<=count;x++){
    const y=flat?0:Math.cos(.38*x)*Math.sin(.5*z)*.63+(x>17?.76:0)
    m.vertex(x,y,-z,0xeedd88)
    layer.push(flat?2:Math.max(-1,Math.min(2,x+z-26)),flat?5:z-15.2)
    if(z&&x){
      const i=z*(count+1)+x
      m.quad(i-count-2,i-count-1,i,i-1)
    }
  }
  const geo=m.geometry()
  geo.setAttribute('layer',new T.Float32BufferAttribute(layer,2))
  return geo
}

test('every mix of adjacent terrain levels covers each tile once without cracks or reversed triangles',()=>{
  for(const count of [14,30,40]){
    const cells=terrainPatches(grid(count),count)
    const n=count+1
    assert.ok(cells.reduce((t,c)=>t+c.coarse!.length,0)<count*count*6*.72)
    for(const pattern of [0,-1,0x5555,0x3333,0xaaaa,0x5167]){
      let twiceArea=0
      const edges=new Map<number,number>()
      function edge(i:number,j:number){
        const key=Math.min(i,j)*n*n+Math.max(i,j)
        const old=edges.get(key)
        if(old===undefined)edges.set(key,i-j)
        else{assert.equal(old,j-i);edges.delete(key)}
      }
      for(const [i,cell] of cells.entries()){
        const ids=(pattern>>i)&1?cell.ids:cell.coarse!
        for(let k=0;k<ids.length;k+=3){
          const a=ids[k],b=ids[k+1],c=ids[k+2]
          const area=(b%n-a%n)*(Math.floor(c/n)-Math.floor(a/n))-(c%n-a%n)*(Math.floor(b/n)-Math.floor(a/n))
          assert.ok(area>0,'Ground triangle winding')
          twiceArea+=area
          edge(a,b);edge(b,c);edge(c,a)
        }
      }
      assert.equal(twiceArea,count*count*2)
      assert.equal(edges.size,4*count)
      for(const [key,delta] of edges){
        const a=Math.floor(key/(n*n)),b=key%(n*n)
        if(Math.abs(delta)===1)assert.ok(b<n||a>=count*n)
        else assert.ok(b-a===n&&(a%n===0||a%n===count))
      }
    }
  }
})

test('terrain stays dense nearby and does not resubmit indices for small camera oscillations',()=>{
  const geo=grid(12,true),cell=terrainPatches(geo,12)
  const mesh=drawPatches(new T.Mesh(geo,new T.MeshBasicMaterial()),cell,()=>14)
  const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100)
  function visit(y:number){
    camera.up.set(0,0,-1)
    camera.position.set(6,y,-6)
    camera.lookAt(6,0,-6)
    camera.updateMatrixWorld()
    mesh.onBeforeRender(null!,null!,camera,geo,mesh.material,null!)
    return geo.drawRange.count
  }
  assert.equal(visit(4),864)
  assert.equal(visit(15),864)
  assert.ok(visit(17)<864*.42)
  const version=geo.index!.version
  for(const y of [15,13.7,15.1,14,17,14])assert.equal(visit(y),cell[0].coarse!.length)
  assert.equal(geo.index!.version,version)
  assert.equal(visit(11),864)
  assert.equal(geo.index!.version,version+1)
})

test('all 17 rigs keep moving vertices inside their bounds and return to full detail on the same bones',()=>{
  const poses:Pose[]=[{}, {speed:6,stance:'walk'}, {roll:.52,air:1}, {punch:1}, {swing:-1,slam:.9}, {charge:1}, {stance:'glide',air:1}, {climb:.71,look:.2}, {stance:'talk',mouth:1}]
  const pos=new T.Vector3()
  for(const role of roles){
    const actor=createActor(role)
    const meshes:T.SkinnedMesh[]=[]
    actor.root.traverse(m=>{if(m instanceof T.SkinnedMesh)meshes.push(m)})
    assert.equal(meshes.length,1,role)
    const mesh=meshes[0],skeleton=mesh.skeleton,geometry=mesh.geometry
    const size=()=>Math.min(mesh.geometry.index!.count,mesh.geometry.drawRange.count)
    const high=size()
    actor.root.position.set(6,3,-2)
    actor.root.rotation.set(.05,2,.04)
    actor.root.scale.setScalar(1.23)
    for(const compact of [true,false]){
      actor.detail!(compact)
      assert.equal(mesh.skeleton,skeleton)
      assert.ok(compact?size()<=high*.87:size()===high,role+' '+size()+' / '+high)
      const g=mesh.geometry,a=g.index!.array
      const begin=g.drawRange.start
      const vertices=new Set(a.subarray(begin,begin+size()))
      assert.ok(vertices.size>240)
      for(const pose of poses){
        actor.animate(1/15,pose)
        actor.root.updateMatrixWorld(true)
        const sphere=mesh.boundingSphere!
        assert.ok(mesh.frustumCulled&&sphere)
        for(const id of vertices){
          mesh.getVertexPosition(id,pos)
          if(!pos.toArray().every(Number.isFinite)||!sphere.containsPoint(pos))
            assert.fail(role+' outside '+sphere.radius+' '+pos.toArray().join(','))
        }
      }
    }
    assert.equal(mesh.geometry,geometry)
    disposeTree(actor.root)
  }
})
