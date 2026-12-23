import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {createActor} from '../src/game/souls.ts'
import {roles} from '../src/game/roster.ts'
import {Wardrobe} from '../src/art/gear.ts'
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
    // In rig space the shell stays just below the sole, even for the
    // smallest runners. Enclosure alone would also pass a giant bubble.
    const floor=(shell.position.y-shell.scale.y-root.position.y)/root.scale.y
    assert.ok(floor>-.7&&floor<-.2,role+' shield floor '+floor)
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
    // Moving hats include separate meshes for the feather and the toque.
    // A weapon can reach through the rim, but the crown must stay inside.
    const gear=new Wardrobe(actor,role)
    actor.kit?.(false)
    for(const outfit of ['chef','straw']){
      gear.equip('','',outfit)
      const hat=root.getObjectByName('gear.'+outfit)!
      placeShield(shell,role,root.position,root.rotation.y,Math.PI/6,outfit)
      shell.updateMatrixWorld(true)
      inverse.copy(shell.matrixWorld).invert()
      let peak=0
      for(let i=0;i<48;i++){
        const pose={speed:i<16?0:5.97}
        actor.animate(1/24,pose)
        gear.update(1/24,pose)
        if(i%3)continue
        root.updateMatrixWorld(true)
        hat.traverse(o=>{
          if(!(o instanceof T.Mesh))return
          toShell.multiplyMatrices(inverse,o.matrixWorld)
          const positions=o.geometry.getAttribute('position')
          for(let j=0;j<positions.count;j++){
            v.fromBufferAttribute(positions,j).applyMatrix4(toShell)
            peak=Math.max(peak,v.lengthSq())
          }
        })
      }
      assert.ok(peak>0&&peak<=1,role+' '+outfit+' extent '+Math.sqrt(peak).toFixed(3))
    }
    gear.dispose()
    disposeTree(root)
  }
})
