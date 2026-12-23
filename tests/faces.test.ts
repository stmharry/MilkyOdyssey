import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {Hero} from '../src/art/hero.ts'
import {bodySkin,mouthLine} from '../src/art/form.ts'
import {disposeTree} from '../src/art/mesh.ts'

test('the muzzle follows the lip and keeps its profile across camera detail levels',()=>{
  for(const pink of [false,true]){
    const ray=new T.Raycaster()
    const levels=[false,true].map(compact=>{
      const mesh=new T.Mesh(bodySkin(pink,compact))
      const sample=(x:number,y:number)=>{
        ray.set(new T.Vector3(x,mouthLine(pink)+y,2),new T.Vector3(0,0,-1))
        return ray.intersectObject(mesh,false)[0].point.z
      }
      const center=sample(0,0)
      assert.ok(Math.abs(center-(pink?.443:.481))<.01)
      for(const side of [-1,1]){
        const corner=sample(side*.078,0)
        assert.ok(corner>center-.04&&corner<center-.007)
        assert.ok(sample(side*.052,.039)>.387)
      }
      const chin=sample(0,-.046)
      assert.ok(chin<center-.015)
      return center
    })
    assert.ok(Math.abs(levels[0]-levels[1])<.008)
    const rig=new Hero(pink)
    const meshes:T.Mesh[]=[]
    rig.root.traverse(item=>{if(item instanceof T.Mesh)meshes.push(item)})
    assert.equal(meshes.length,3,'One continuous skin and two corneas')
    for(const eye of rig.eyes){
      assert.equal(eye.children.length,1)
      assert.equal(eye.parent,rig.head)
    }
    for(let i=0;i<151;i++){
      rig.animate(1/30,{stance:'stun',glance:1,look:.5})
      for(const eye of rig.eyes)assert.ok(eye.scale.y>0,'blink should never invert the eye')
    }
    disposeTree(rig.root)
  }
})

test('a fist closes only the striking hand, with matching surface normals and shadow geometry',()=>{
  const delta=new T.Vector3(),normal=new T.Vector3()
  for(const pink of [false,true]){
    const hero=new Hero(pink)
    for(const compact of [false,true]){
      hero.detail(compact)
      const mesh=hero.mesh,g=mesh.geometry,grips=mesh.morphTargetInfluences!
      assert.equal(grips.length,2)
      assert.ok(g.morphTargetsRelative&&mesh.castShadow)
      const ids=new Set<number>()
      for(const [k,side] of [-1,1].entries()){
        hero.animate(1/60,{punch:side})
        assert.equal(grips[k],1)
        assert.equal(grips[1-k],0)
        const pos=g.morphAttributes.position![k],dir=g.morphAttributes.normal![k]
        assert.equal(pos.count,g.attributes.position.count)
        let changed=0,extent=0
        for(let i=0;i<pos.count;i++){
          const r=delta.fromBufferAttribute(pos,i).length()
          assert.ok(Number.isFinite(r))
          if(!r)continue
          changed++
          extent=Math.max(extent,r)
          assert.equal(g.attributes.skinIndex.getX(i),k?11:5)
          assert.equal(g.attributes.skinWeight.getX(i),1)
          assert.ok(!ids.has(i))
          ids.add(i)
          normal.fromBufferAttribute(g.attributes.normal,i).add(delta.fromBufferAttribute(dir,i))
          assert.ok(normal.length()<1.001)
        }
        assert.ok(changed>=220&&extent>.15&&extent<.21)
      }
      hero.animate(1/60,{charge:1})
      assert.deepEqual(grips,[1,1])
    }
    disposeTree(hero.root)
  }
})

test('thinking fingers rest below the lip and the other hand supports the elbow through a breath',()=>{
  const hero=new Hero(),v=new T.Vector3()
  for(const compact of [false,true]){
    hero.detail(compact)
    const [left,right]=hero.limbs
    for(let i=0;i<235;i++){
      hero.animate(1/60,{stance:'ponder'})
      if(i<60||i%15)continue
      hero.root.updateMatrixWorld(true)
      const elbow=left.fore.getWorldPosition(new T.Vector3())
      const lip=hero.head.localToWorld(new T.Vector3(0,mouthLine(false)-1.725,.376))
      const wrist=right.hand.getWorldPosition(new T.Vector3())
      assert.ok(wrist.y<elbow.y)
      const mesh=hero.mesh
      const near=mesh.geometry.morphAttributes.position!.map((p,k)=>{
        let distance=Infinity
        for(let i=0;i<p.count;i++){
          if(!p.getX(i)&&!p.getY(i)&&!p.getZ(i))continue
          mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
          distance=Math.min(distance,v.distanceTo(k?elbow:lip))
        }
        return distance
      })
      assert.ok(near[0]>.003&&near[0]<.04,'fingertips under the lip '+near[0])
      assert.ok(near[1]>.076&&near[1]<.122,'elbow radius '+near[1])
    }
  }
  disposeTree(hero.root)
})
