import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { ranges, sunward } from '../src/world/skyline.ts'
import { village } from '../src/world/valley.ts'

test('all seven mountain ranges wind inward, close at the meridian and leave the village sunrise visible',()=>{
  const camera=new T.OrthographicCamera(-352,352,352,-352,.1,780)
  camera.position.set(0,379,0)
  camera.up.set(0,0,-1)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const map=new T.DataTexture()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(const seed of [village.seed,30179,29341,30347,4420,51973,621371]){
    const {model}=ranges(seed,map)
    const g=model.geometry,p=g.getAttribute('position')
    model.onBeforeRender(null!,null!,camera,g,model.material,null!)
    const vertices=g.index!.array
    assert.equal(g.drawRange.count,vertices.length)
    assert.ok(vertices.length/3<39500)
    const boundary=new Set<number>()
    function edge(u:number,v:number){
      if(!boundary.delete(v*p.count+u))boundary.add(u*p.count+v)
    }
    for(let i=0;i<vertices.length;i+=3){
      const u=vertices[i],v=vertices[i+1],w=vertices[i+2]
      a.fromBufferAttribute(p,u);b.fromBufferAttribute(p,v);c.fromBufferAttribute(p,w)
      assert.ok(b.sub(a).cross(c.sub(a)).dot(a)<0,'ridge folded through itself')
      edge(u,v);edge(v,w);edge(w,u)
    }
    // Only the upper and lower profiles of the three rings are open.
    const degree=new Uint8Array(p.count)
    for(const key of boundary){
      const u=Math.floor(key/p.count),v=key%p.count
      assert.equal(Math.sign(p.getY(u)),Math.sign(p.getY(v)))
      assert.ok(Math.abs(Math.atan2(p.getX(v),-p.getZ(v))-Math.atan2(p.getX(u),-p.getZ(u)))<.03||
        p.getZ(v)>0&&p.getZ(u)>0&&p.getX(v)*p.getX(u)<=0)
      degree[u]++;degree[v]++
    }
    assert.ok(degree.every(d=>d===0||d===2))
    if(seed===village.seed){
      for(const z of [33,26,21,14,8])for(const x of [-2,1,4]){
        const origin=new T.Vector3(x,village.floor(x,z)+1.51,z)
        const ray=new T.Raycaster(origin,sunward)
        assert.equal(ray.intersectObject(model).length,0,'summit eclipsed the first walk')
      }
    }
    g.dispose();model.material.dispose()
  }
  map.dispose()
})
