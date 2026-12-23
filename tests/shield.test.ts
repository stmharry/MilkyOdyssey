import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {createActor} from '../src/game/souls.ts'
import {roles} from '../src/game/roster.ts'
import {placeShield} from '../src/art/shield.ts'
import {disposeTree} from '../src/art/mesh.ts'

test('the shield encloses the full standing and running silhouette at its smallest pulse',()=>{
  const shell=new T.Object3D(),v=new T.Vector3(),toShell=new T.Matrix4()
  for(const role of roles){
    const actor=createActor(role),root=actor.root
    root.position.set(-7.33,1.428,24.9)
    root.rotation.y=-.93
    const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
    assert.ok(mesh,role)
    placeShield(shell,role,root.position,root.rotation.y,Math.PI/6,'')
    shell.updateMatrixWorld(true)
    const inverse=shell.matrixWorld.clone().invert()
    let far=0
    for(let i=0;i<224;i++){
      actor.animate(1/60,{speed:i<103?0:5.97})
      if(i%9!==0)continue
      actor.detail?.(i%2===0)
      actor.kit?.(i%4<2)
      root.updateMatrixWorld(true)
      toShell.multiplyMatrices(inverse,mesh.matrixWorld)
      const g=mesh.geometry,{start,count}=g.drawRange
      for(const j of new Set(g.index!.array.subarray(start,start+count))){
        mesh.getVertexPosition(j,v).applyMatrix4(toShell)
        far=Math.max(far,v.lengthSq())
      }
    }
    assert.ok(far>0&&far<=1,role+' guard extent '+Math.sqrt(far).toFixed(3))
    disposeTree(root)
  }
})
