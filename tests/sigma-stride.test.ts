import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { createActor } from '../src/game/souls.ts'
import { disposeTree } from '../src/art/mesh.ts'
import { village } from '../src/world/valley.ts'

test('the rival plants the same patch of web while the lead walks, charges and sprints',()=>{
  for(const compact of [false,true])for(const hz of [30,60]){
    const actor=createActor('sigma'),{root}=actor
    actor.detail!(compact)
    const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
    const g=mesh.geometry,{start,count}=g.drawRange
    const ids=[...new Set(g.index!.array.subarray(start,start+count))]
    const soles=[-1,1].map(side=>ids.filter(i=>
      mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name==='boot.'+side&&
      g.attributes.position.getY(i)<.012))
    const point=new T.Vector3(),center=new T.Vector3()
    const forward=new T.Vector3(.6,0,.8)
    root.rotation.y=Math.atan2(forward.x,forward.z)
    for(const [speed,charge] of [[1,0],[3.16,0],[3.24,1],[6.32,0],[6.32*1.12,0]]){
      const feet=soles.map(ids=>({ids,at:new T.Vector3(),frames:0,holds:0,high:0}))
      for(let n=-hz;n<hz*2;n++){
        root.position.copy(forward).multiplyScalar(speed*n/hz)
        actor.animate(1/hz,{speed,charge})
        if(n<0)continue
        root.updateMatrixWorld(true)
        for(const foot of feet){
          let floor=Infinity
          center.set(0,0,0)
          for(const i of foot.ids){
            mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
            floor=Math.min(floor,point.y)
            center.add(point)
          }
          center.divideScalar(foot.ids.length)
          assert.ok(floor>-.001)
          foot.high=Math.max(foot.high,floor)
          if(floor>.01){foot.frames=0;continue}
          center.y=0
          if(!foot.frames)foot.at.copy(center)
          else assert.ok(foot.at.distanceTo(center)<.01,'planted pad moved over 1 cm at '+speed+' m/s')
          if(++foot.frames===hz/15)foot.holds++
        }
      }
      for(const foot of feet){
        assert.ok(foot.holds>=(speed<2?1:2),'each foot needs repeated multi-frame ground contact')
        assert.ok(foot.high>(speed<2?.03:.06),'recover the foot between plants')
      }
    }
    disposeTree(root)
  }
})

test('both webs sit flat on a slope even when the rival turns across it',()=>{
  for(const compact of [false,true]){
    const actor=createActor('sigma'),{root}=actor
    actor.detail!(compact)
    const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
    const g=mesh.geometry,{start,count}=g.drawRange
    const ids=[...new Set(g.index!.array.subarray(start,start+count))]
    const soles=[-1,1].map(side=>ids.filter(i=>mesh.skeleton.bones[
      g.attributes.skinIndex.getX(i)].name==='boot.'+side))
    const p=new T.Vector3()
    for(const slope of [.27,-.445])for(const yaw of [0,Math.PI/4,Math.PI/2]){
      const floor=(x:number,z:number)=>2+slope*(.6*x+.8*z)
      root.position.set(0,2.012,0)
      root.rotation.y=Math.atan2(.6,.8)+yaw
      actor.animate(1/60,{})
      actor.conform!(1/60,{land:{...village,floor},solidLength:(_from,_dir,d)=>d})
      root.updateMatrixWorld(true)
      for(const sole of soles){
        let min=Infinity
        const rim=[]
        for(const id of sole){
          mesh.getVertexPosition(id,p).applyMatrix4(mesh.matrixWorld)
          const height=p.y-floor(p.x,p.z)
          min=Math.min(min,height)
          if(Math.abs(g.attributes.position.getY(id)-.009)<1e-5)rim.push(height)
        }
        assert.ok(Math.abs(min-.012)<.001,'planted sole lost the surface')
        assert.ok(rim.length>=8&&Math.max(...rim)-Math.min(...rim)<.001,'pad needs to follow ground normal')
      }
    }
    disposeTree(root)
  }
})
