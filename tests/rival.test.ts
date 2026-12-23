import test from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { createActor } from '../src/game/souls.ts'
import { holdRim, support } from '../src/art/river-wish.ts'
import { bridgeHeight } from '../src/world/valley.ts'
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
      gaze:bone('gaze.1').rotation.y,chin:point('hand.-1'),shoulder:point('arm.1'),
      left:point('boot.-1'),right:point('boot.1'),
    }
  }
  // Settle the proud stance before directing the look.
  actor.animate(2,{stance:'proud',look:.22})
  const rest=pose(0),eyes=pose(.16),nod=pose(.48),hold=pose(.72),turn=pose(1)
  assert.ok(eyes.gaze<rest.gaze-.1)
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

test('both punches meet the target on slopes, including at full stretch',()=>{
  const p=new T.Vector3()
  for(const compact of [false,true]){
    const actor=createActor('sigma'),{root}=actor
    root.position.set(16.6,3.94,-17.14)
    root.rotation.y=2.22
    actor.detail!(compact)
    const mesh=root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
    const g=mesh.geometry,{start,count}=g.drawRange
    const skin=[...new Set(g.index!.array.subarray(start,start+count))]
    for(const sign of [-1,1]){
      const hand=skin.filter(i=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name==='hand.'+sign)
      for(const [x,y,z] of [[0,.84,1.36],[.13,1.5,1.88],[-.18,.76,3.73],[0,2.45,4.26]]){
        const target=new T.Vector3(x,y,z).applyQuaternion(root.quaternion).add(root.position)
        actor.animate(1/60,{speed:2.58,punch:sign*.994,punchAt:target.clone()})
        root.updateMatrixWorld(true)
        let distance=Infinity
        for(const i of hand)distance=Math.min(distance,mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).distanceTo(target))
        assert.ok(distance<.09,'the striking hand missed by '+distance)
        const palm=root.getObjectByName('hand.'+sign)!
        const cuff=root.getObjectByName('wrist.'+sign)!
        assert.ok(cuff.position.distanceTo(palm.position)<.001)
      }
    }
    disposeTree(root)
  }
})

test('the thinking hand unfolds onto the wrist at supper, the other hand holds the lamp',()=>{
  for(const side of [-1,1]){
    const actor=createActor('sigma'),{root}=actor
    const supper=side<0
    if(supper)root.position.set(.88,0,-1.81)
    else root.position.set(1.01,bridgeHeight(3.924),3.924)
    root.rotation.y=supper?-.42:Math.PI/2+.441
    const reach=supper?support(root,side):holdRim(root,side)
    const wrist=root.getObjectByName('wrist.'+side)!,hand=root.getObjectByName('hand.'+side)!
    const p=new T.Vector3(),q=new T.Vector3()
    for(let i=0;i<=60;i++){
      actor.animate(1/60,{look:.14,glance:supper?-.42:.27})
      const mark=supper?new T.Vector3(.105+.19*Math.exp(-3.82*i/60),1.414,-1.02):
        new T.Vector3(1.986,bridgeHeight(3)+1.35,2.992)
      reach(mark,1)
      if(!supper)mark.add(new T.Vector3(-.211,-.088,.215))
      hand.getWorldPosition(p)
      assert.ok(wrist.getWorldPosition(q).distanceTo(p)<.001,'separated cuff')
      assert.ok(mark.distanceTo(p)<.001,'missed mark '+mark.distanceTo(p))
    }
    disposeTree(root)
  }
})

test('stop time raises a single finger and returns both hands of the clock to noon',()=>{
  for(const compact of [true,false]){
    const actor=createActor('sigma'),{root}=actor
    actor.detail!(compact)
    const bone=(id:string)=>root.getObjectByName(id)!
    const point=(id:string)=>bone(id).getWorldPosition(new T.Vector3())
    const minute=bone('clock.1'),hour=bone('clock.-1')
    // Start just short of six. The minute hand passes it mid-gesture.
    actor.animate(0,{})
    const before=(Math.PI-.04-minute.rotation.z)/.38
    actor.animate(before,{})
    // Compare to the same instant of free idle. His whole torso can turn
    // during these 48 frames, even when neither arm gets a skill cue.
    const idle=createActor('sigma')
    idle.animate(before+48/60,{})
    const rest=idle.root.getObjectByName('hand.1')!.getWorldPosition(new T.Vector3())
    disposeTree(idle.root)
    let previous=minute.rotation.z
    for(let i=1;i<=24;i++){
      actor.animate(1/60,{halt:i/24})
      assert.ok(Math.abs(previous-minute.rotation.z)<.17,'direction changed halfway')
      previous=minute.rotation.z
    }
    assert.ok(point('hand.-1').distanceTo(point('hand.1'))>1)
    assert.ok(point('fingertip').y>point('hand.1').y+.2)
    assert.ok(point('fingertip').sub(point('index')).normalize().y>.975)
    for(const hand of [minute,hour])assert.ok(Math.cos(hand.rotation.z)>.99999)
    for(let i=23;i>=0;i--)actor.animate(1/60,{halt:i/24})
    assert.ok(rest.distanceTo(point('hand.1'))<.001)
    assert.ok(Math.cos(minute.rotation.z)<-.8)
    disposeTree(root)
  }
})
