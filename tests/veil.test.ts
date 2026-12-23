import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {veilArt} from '../src/art/companions/grove.ts'
import {Collision,initPhysics} from '../src/engine/physics.ts'
import {village} from '../src/world/valley.ts'
import {disposeTree} from '../src/art/mesh.ts'
import type {Pose} from '../src/art/hero.ts'

function study(compact=false){
  const actor=veilArt(), {root}=actor
  actor.detail!(compact)
  const joint=(name:string)=>root.getObjectByName(name)!
  const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const g=mesh.geometry, {position,color,skinIndex}=g.attributes
  const {start,count}=g.drawRange
  const index=g.index!.array.subarray(start,start+count)
  const drawn=[...new Set(index)]
  const bone=(i:number)=>mesh.skeleton.bones[skinIndex.getX(i)].name
  const pos=new T.Vector3()
  function bounds(ids:number[]){
    const box=new T.Box3()
    for(const i of ids)box.expandByPoint(mesh.getVertexPosition(i,pos).applyMatrix4(mesh.matrixWorld))
    return box
  }
  function pose(p:Pose,dt=1/60){
    actor.animate(dt,p)
    root.updateMatrixWorld(true)
  }
  pose({},0)
  return {actor,root,joint,mesh,pose,position,color,bone,index,drawn,bounds}
}

test('one slender skin connects the crown and hips with a continuous warm throat stripe',()=>{
  for(const compact of [false,true]){
    const {root,pose,index,position,color,bone,drawn,bounds}=study(compact)
    const neighbors=new Map<number,number[]>()
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const a=index[i+j],b=index[i+(j+1)%3]
      if(!neighbors.has(a))neighbors.set(a,[])
      neighbors.get(a)!.push(b)
    }
    const body=new Set([drawn.find(i=>bone(i)==='body'&&position.getY(i)<.33)!])
    for(const i of body)for(const j of neighbors.get(i)!)body.add(j)
    const shell=[...body]
    const heights=shell.map(i=>position.getY(i))
    assert.ok(Math.max(...heights)>3.21&&Math.min(...heights)<.31)
    for(const y of [.65,.96,1.25,1.56,1.93,2.2,2.46,2.69]){
      const band=shell.filter(i=>Math.abs(position.getY(i)-y)<.11)
      assert.ok(band.length)
      const near=band.reduce((a,b)=>position.getZ(a)>position.getZ(b)?a:b)
      const back=band.reduce((a,b)=>position.getZ(a)<position.getZ(b)?a:b)
      assert.ok(color.getZ(near)>.24&&color.getZ(back)<.062)
      assert.ok(color.getX(near)>.95&&color.getX(back)>.95)
      const width=Math.max(...band.map(i=>position.getX(i)))
      assert.ok(width>.147&&width<(y>2?.224:.29))
    }
    pose({look:.46,stance:'talk'},.25)
    const box=bounds(drawn)
    assert.ok(box.max.y>3.15&&box.max.y<3.36)
    assert.ok(box.min.y>-.01&&box.min.y<.009)
    disposeTree(root)
  }
})

test('a flat lip and near-still green eyes survive speaking, nodding and running',()=>{
  for(const compact of [false,true]){
    const {root,pose,mesh,joint,drawn,bounds,bone,color}=study(compact)
    const lips=drawn.filter(i=>bone(i)==='mouth')
    const lip=bounds(lips).getSize(new T.Vector3())
    assert.ok(lip.x>.188&&lip.y<.026)
    const ray=new T.Raycaster(),forward=new T.Vector3()
    for(const s of [-1,1]){
      const ids=drawn.filter(i=>bone(i)==='gaze.'+s)
      assert.ok(ids.some(i=>color.getY(i)>color.getX(i)*1.18&&color.getY(i)>.31))
      assert.ok(ids.some(i=>color.getX(i)<.014&&color.getY(i)<.014))
      const limb=drawn.filter(i=>bone(i)==='hand.'+s)
      const fingers=bounds(limb)
      assert.ok(fingers.min.y>1.49&&fingers.max.y<1.84)
      assert.ok(limb.some(i=>color.getX(i)<.17))
      const iris=joint('gaze.'+s),lid=joint('blink.'+s)
      const still=iris.position.clone()
      for(const p of [{},{mouth:1,look:.32},{speed:6},{punch:-1},{charge:1}]){
        pose(p,.053)
        if(lid.scale.y<.68)continue
        forward.set(0,0,1).transformDirection(lid.matrixWorld)
        ray.set(iris.getWorldPosition(new T.Vector3()).addScaledVector(forward,1),forward.clone().negate())
        const hit=ray.intersectObject(mesh)[0]!
        assert.equal(bone(hit.face!.a),'gaze.'+s)
        assert.ok(iris.position.distanceTo(still)<.001)
      }
    }
    disposeTree(root)
  }
})

test('the low tail arcs up behind the heels and the feet trade weight without skating',()=>{
  for(const compact of [false,true]){
    const {root,pose,drawn,bone,bounds,joint}=study(compact)
    const feet=[-1,1].map(s=>drawn.filter(i=>bone(i)==='boot.'+s))
    const tail=drawn.filter(i=>bone(i).startsWith('tail.'))
    const all=bounds(tail)
    assert.ok(all.min.z< -1.54&&all.min.y>.131&&all.min.y<.226&&all.max.y>1.02)
    const tip=joint('tail.tip').getWorldPosition(new T.Vector3())
    assert.ok(tip.x>.332&&tip.z< -1.291)
    const lifts=[0,0]
    for(let i=0;i<66;i++){
      pose({speed:6})
      const low=feet.map(ids=>bounds(ids).min.y)
      for(const j of [0,1])lifts[j]=Math.max(lifts[j],low[j])
      assert.ok(Math.min(...low)>-.017&&Math.min(...low)<.016)
      assert.ok(bounds(tail).min.y>.114)
    }
    assert.ok(Math.min(...lifts)>.045)
    disposeTree(root)
  }
})

test('the tail clears rising land and turns along Rapier walls without snapping across the body',async()=>{
  await initPhysics()
  for(const slope of [.82,-.53,0])for(const scale of [1,.79])for(const dir of [1,-1]){
    const wall=-.45
    const land={...village,floor:(x:number,z:number)=>slope?x*.115-z*slope:0,water:-4.05}
    const field=new Collision(land,slope?[]:[{x:0,y:1.15,z:wall-.5,width:10,depth:1,height:3}])
    try{
      const {actor,root,mesh,drawn,joint,bone}=study(scale<1)
      root.scale.setScalar(scale)
      const ids=drawn.filter(i=>bone(i).startsWith('tail.'))
      const v=new T.Vector3(),last=new T.Vector3()
      let clearance=10,ground=10,step=0
      for(let i=0;i<160;i++){
        root.rotation.y=dir*i*Math.PI/80
        actor.animate(1/60,{speed:i<66?0:5.9,punch:i>85?.5+.5*Math.cos(i*.32):0})
        actor.conform!(1/60,field)
        root.updateMatrixWorld(true)
        const tip=joint('tail.tip').getWorldPosition(v)
        if(i)step=Math.max(step,tip.distanceTo(last))
        last.copy(tip)
        for(const j of ids){
          mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld)
          ground=Math.min(ground,v.y-land.floor(v.x,v.z))
          clearance=Math.min(clearance,v.z-wall)
        }
      }
      const label=JSON.stringify({slope,scale,dir,ground,clearance,step})
      assert.ok(ground>0,label)
      if(!slope)assert.ok(clearance>0&&step<.24,label)
      disposeTree(root)
    }finally{field.dispose()}
  }
})
