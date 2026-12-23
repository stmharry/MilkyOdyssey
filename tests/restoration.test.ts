import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { disposeTree } from '../src/art/mesh.ts'
import { restoration } from '../src/art/restoration.ts'
import { village } from '../src/world/valley.ts'

const sites=['mill','stall','gate'] as const

test('restoring each site adds geometry within the mobile budget and leaves rank zero empty',()=>{
  for(const project of sites.keys()){
    let previous=-1
    for(let rank=0;rank<=3;rank++){
      const {root}=restoration(village,project,rank)
      assert.deepEqual(root.position.toArray(),[0,0,0])
      if(!rank)assert.equal(root.children.length,0)
      let draws=0,tris=0
      root.traverse(m=>{
        if(!(m instanceof T.Mesh))return
        assert.ok(m.frustumCulled&&!m.castShadow)
        assert.ok(!Array.isArray(m.material))
        draws++
        tris+=m.geometry.index!.count/3
      })
      assert.ok(draws<=4&&tris<=4000&&tris>previous)
      previous=tris
      disposeTree(root)
    }
  }
})

test('completed projects animate in absolute time and stay clear of the gate opening, sails and paths',()=>{
  for(const [project,type] of sites.entries()){
    const {root,update}=restoration(village,project,3)
    assert.ok(update)
    const lot=village.lots.find(l=>l.type===type)!
    const origin=new T.Vector3(lot.x,lot.base,lot.z), up=new T.Vector3(0,1,0)
    const v=new T.Vector3()
    function sample(t:number){
      update!(t)
      root.updateMatrixWorld()
      const positions:number[]=[]
      root.traverse(m=>{
        if(!(m instanceof T.Mesh))return
        const {position}=m.geometry.attributes
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i)
          assert.ok(m.geometry.boundingSphere!.distanceToPoint(v)<1e-6)
          v.applyMatrix4(m.matrixWorld).sub(origin).applyAxisAngle(up,-lot.yaw)
          const {x,y,z}=v
          positions.push(x,y,z)
          assert.ok(y>.85)
          if(type==='mill')assert.ok(z<3.6&&y<5.7&&Math.hypot(x,z)<(y<2?3.12:3.34))
          if(type==='stall')assert.ok(Math.abs(x)<1.64&&y<2.7&&Math.abs(z)<(y<1.65?1.17:1.35))
          if(type==='gate')assert.ok(Math.abs(x)<3.7&&y<7.5&&Math.abs(z)<1.6&&(y>=4.24||Math.abs(x)>2.018))
        }
      })
      return positions
    }
    const first=sample(.25)
    const later=sample(1.9)
    assert.ok(later.some((value,i)=>Math.abs(value-first[i])>.02))
    assert.deepEqual(sample(.25),first)
    disposeTree(root)
  }
})
