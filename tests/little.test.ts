import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { littleArt } from '../src/art/companions/echoes.ts'
import { disposeTree } from '../src/art/mesh.ts'

test('小奶蛙 plants one foot through the late reach and alternates contact at a run',()=>{
  for(const compact of [false,true]){
    const actor=littleArt()
    actor.detail!(compact)
    const mesh=actor.root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
    const g=mesh.geometry,{start,count}=g.drawRange
    const ids=[...new Set(g.index!.array.subarray(start,start+count))]
    const part=(name:string)=>ids.filter(i=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name===name)
    const [left,right]=[part('boot.-1'),part('boot.1')]
    const carried:[number,number][]=g.userData.carry
    const body=part('body').filter(i=>!carried.some(([a,b])=>i>=a&&i<b))
    const bounds=(vertices:number[])=>{
      const box=new T.Box3(),point=new T.Vector3()
      for(const i of vertices)box.expandByPoint(mesh.getVertexPosition(i,point))
      return box
    }
    const hand=actor.root.getObjectByName('hand.-1')!
    const palm=part('hand.1')
    actor.root.updateMatrixWorld(true)
    const planted=bounds(left)
    let delayed=false,caught=false
    for(let i=0;i<138;i++){
      actor.animate(1/30,{})
      actor.root.updateMatrixWorld(true)
      const support=bounds(left)
      assert.ok(support.min.distanceTo(planted.min)<.001&&support.max.distanceTo(planted.max)<.001,'sliding foot')
      const foot=bounds(right)
      assert.ok(foot.min.y>-.005,'heel dug in '+foot.min.y)
      if(foot.min.y<.24){delayed=false;continue}
      const height=hand.getWorldPosition(new T.Vector3()).y
      if(height<.75)delayed=true
      if(delayed&&height>1&&foot.max.x>bounds(body).max.x+.2&&bounds(palm).min.y>foot.max.y)caught=true
    }
    assert.ok(caught,'the raised foot should stay visible from behind through the late reach')
    actor.animate(1,{speed:6})
    let first=false,second=false
    for(let i=0;i<60;i++){
      actor.animate(1/60,{speed:6})
      actor.root.updateMatrixWorld(true)
      const a=bounds(left).min.y,b=bounds(right).min.y
      assert.ok(Math.abs(Math.min(a,b))<.005,'contact '+a+' '+b)
      first ||= a>.095
      second ||= b>.095
    }
    assert.ok(first&&second)
    disposeTree(actor.root)
  }
})
