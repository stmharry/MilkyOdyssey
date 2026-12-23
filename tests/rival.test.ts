import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { sigmaArt } from '../src/art/companions/echoes.ts'
import { disposeTree } from '../src/art/mesh.ts'

test('the summit stare leads the chin, holds, then turns both shoulders over planted feet',()=>{
  const actor=sigmaArt(),{root}=actor
  const bone=(id:string)=>root.getObjectByName(id)!
  const point=(id:string)=>bone(id).getWorldPosition(new T.Vector3())
  function pose(glance:number){
    actor.animate(.1,{stance:'proud',look:.22,glance})
    root.updateMatrixWorld(true)
    return {
      gaze:bone('gaze.1').position.x,chin:point('hand.1'),shoulder:point('arm.1'),
      left:point('boot.-1'),right:point('boot.1'),
    }
  }
  // Settle the proud stance before directing the look.
  actor.animate(2,{stance:'proud',look:.22})
  const rest=pose(0),eyes=pose(.16),nod=pose(.48),hold=pose(.72),turn=pose(1)
  assert.ok(eyes.gaze<rest.gaze-.01)
  assert.ok(eyes.chin.distanceTo(rest.chin)<.005)
  assert.ok(nod.chin.distanceTo(eyes.chin)>.09)
  assert.ok(hold.chin.distanceTo(nod.chin)<.005)
  assert.ok(hold.shoulder.distanceTo(rest.shoulder)<.005)
  assert.ok(turn.shoulder.distanceTo(hold.shoulder)>.2)
  for(const frame of [eyes,nod,hold,turn]){
    assert.ok(frame.left.distanceTo(rest.left)<.001&&frame.right.distanceTo(rest.right)<.001)
  }
  disposeTree(root)
})

test('the bare shoulders span over three heads and both fists clear a charging stride',()=>{
  for(const compact of [false,true]){
    const actor=sigmaArt(),{root}=actor
    actor.detail!(compact)
    const mesh=root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
    const g=mesh.geometry,{start,count}=g.drawRange
    const ids=[...new Set(g.index!.array.subarray(start,start+count))]
    const joint=(i:number)=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
    const point=(i:number)=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
    const width=(indices:number[])=>new T.Box3().setFromPoints(indices.map(point)).getSize(new T.Vector3()).x
    root.updateMatrixWorld(true)
    const shoulders=ids.filter(i=>joint(i).startsWith('arm.'))
    const head=ids.filter(i=>joint(i)==='body'&&g.attributes.position.getY(i)>1.85)
    assert.ok(width(shoulders)>3*width(head))
    const hands=ids.filter(i=>joint(i).startsWith('hand.'))
    const pad=ids.filter(i=>joint(i)==='boot.1')
    const floor=(part:number[])=>Math.min(...part.map(i=>point(i).y))
    for(const charge of [0,1]){
      let low=Infinity,high=-Infinity
      for(let i=0;i<32;i++){
        actor.animate(1/60,{speed:6,charge})
        root.updateMatrixWorld(true)
        assert.ok(floor(hands)>.03)
        const y=floor(pad)
        low=Math.min(low,y)
        high=Math.max(high,y)
      }
      assert.ok(Math.abs(low)<.01&&high>.085)
    }
    disposeTree(root)
  }
})
