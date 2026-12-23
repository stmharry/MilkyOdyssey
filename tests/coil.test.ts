import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {tricksterArt} from '../src/art/companions/grove.ts'
import type {Pose} from '../src/art/hero.ts'
import {disposeTree} from '../src/art/mesh.ts'

function coil(compact:boolean){
  const actor=tricksterArt(), {root}=actor
  actor.detail!(compact)
  const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const g=mesh.geometry, {start,count}=g.drawRange
  const vertices=new Set(g.index!.array.subarray(start,start+count))
  const joint=(name:string)=>root.getObjectByName(name)!
  function pose(p:Pose,dt=1/60){
    actor.animate(dt,p)
    root.updateMatrixWorld(true)
  }
  return {root,mesh,g,vertices,joint,pose}
}

test('the bottom coil stays wide on the ground and shuffles on alternating edges',()=>{
  for(const compact of [false,true]){
    const {root,mesh,g,vertices,pose}=coil(compact)
    const sole=[...vertices].filter(i=>g.attributes.position.getY(i)<.2)
    const point=new T.Vector3()
    function footprint(p:Pose){
      pose(p)
      const box=new T.Box3()
      for(const i of sole){
        mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
        if(point.y<.022)box.expandByPoint(point)
      }
      assert.ok(box.min.y>=0&&box.min.y<.01)
      assert.ok(box.max.z-box.min.z>.82)
      return box
    }
    for(const p of [{},{charge:1},{punch:1},{swing:-1},{slam:1}]){
      const {min,max}=footprint(p)
      assert.ok(min.x<-.51&&max.x>.51)
    }
    const lifted=new Set<number>()
    for(let frame=0;frame<42;frame++){
      const {min,max}=footprint({speed:6})
      assert.ok(max.x-min.x>.63)
      if(min.x>-.3)lifted.add(-1)
      if(max.x<.3)lifted.add(1)
    }
    assert.equal(lifted.size,2)
    disposeTree(root)
  }
})

test('the last turn sweeps across centre, bends smoothly and closes at a single point',()=>{
  for(const compact of [false,true]){
    const {root,g,vertices}=coil(compact)
    const p=g.attributes.position, point=new T.Vector3()
    // Above the groove the sections are level. Derive each centre from
    // the drawn vertices so the far index set gets its own curve check.
    const sections=new Map<number,T.Box3>()
    for(const i of vertices){
      const y=p.getY(i)
      if(y<1.63)continue
      if(!sections.has(y))sections.set(y,new T.Box3())
      sections.get(y)!.expandByPoint(point.fromBufferAttribute(p,i))
    }
    const rows=[...sections.values()].sort((a,b)=>a.min.y-b.min.y)
    const centres=rows.map(row=>row.getCenter(new T.Vector3()))
    assert.ok(centres.length>10&&centres[0].x<-.12&&centres.at(-1)!.x>.06)
    assert.ok(rows.at(-1)!.getSize(point).length()<.001)
    const tangent=centres.slice(1).map((p,i)=>p.clone().sub(centres[i]))
    for(let i=1;i<tangent.length;i++)assert.ok(tangent[i].angleTo(tangent[i-1])<.42)
    disposeTree(root)
  }
})

test('a slow blink interrupts the sidelong look and the jaw opens independently of the lids',()=>{
  const {root,joint,pose}=coil(false)
  const lid=joint('blink.1'), gaze=joint('gaze.1'), jaw=joint('mouth')
  const still=jaw.position.y
  let shut=0, aside=0
  for(let i=0;i<150;i++){
    pose({},1/30)
    assert.ok(lid.scale.y<.65)
    if(lid.scale.y<.1)shut++
    if(gaze.position.x>.01)aside++
  }
  assert.ok(shut>=3&&shut<12&&aside>10&&aside<45)
  const open=lid.scale.y
  pose({mouth:1},0)
  assert.equal(lid.scale.y,open)
  assert.ok(jaw.position.y<still-.05)
  pose({punch:1},0)
  assert.ok(lid.scale.y>open+.35&&jaw.position.y>still-.05)
  disposeTree(root)
})
