import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { attacks, inside, type Zone } from '../src/game/attacks.ts'
import type { Enemy } from '../src/game/enemy.ts'
import { Refrain, response } from '../src/game/refrain.ts'
import { anotherMorning, fresh, migrate } from '../src/game/save.ts'
import { Trial, bestTimes, clearRecord, earned, keys, medals, purse, record } from '../src/game/trial.ts'
import { village } from '../src/world/valley.ts'
import { littleArt, sigmaArt } from '../src/art/companions/echoes.ts'
import { disposeTree } from '../src/art/mesh.ts'

test('each echo keeps a fastest and an independent best clean run, with one shared final reward',()=>{
  const s=fresh()
  let total=0
  for(const i of keys){
    const attempt=new Trial(i)
    attempt.ticks=600
    attempt.hurt=true
    const amount=attempt.finish(s)
    assert.equal(amount,purse(i)+(i===6?120:0))
    assert.equal(attempt.finish(s),0)
    total+=amount
    assert.equal(s.coins,total)
    assert.equal(record(s,i),10000)
    assert.equal(clearRecord(s,i),0)
    assert.equal(medals(s),i+1)
    const clean=new Trial(i)
    clean.ticks=900
    assert.equal(clean.finish(s),purse(i)+30)
    assert.equal(bestTimes(s,i),'最快 10.00 秒　無傷 15.00 秒')
    total+=purse(i)+30
    const faster=new Trial(i)
    faster.ticks=330
    total+=faster.finish(s)
    assert.equal(clearRecord(s,i),5500)
    assert.equal(record(s,i),5500)
  }
  assert.equal(s.coins,total)
  assert.equal(s.trials,3)
  assert.deepEqual(s.flags,['rematch'])
  assert.deepEqual(earned(migrate(s)),keys)
  s.flags.push('chapter6','r6/meal')
  const next=anotherMorning(s)
  assert.equal(medals(next),7)
  assert.equal(new Trial(6).finish(next),purse(6)+30)
  assert.equal(record(s,6),5500)
})

test('a pre-existing bell win is already playable and trial times are bounded at the save boundary',()=>{
  const old=migrate({schema:4,trials:4,fastest:15605,times:{ledge:41,perfect0:1e20,echo1:1802.3,echo2:-1,echo3:Infinity,echo4:'55',echo7:999,perfect8:3}})
  assert.deepEqual(old.times,{ledge:41,echo1:1802,perfect0:86400000})
  assert.deepEqual(earned(old),[0,1])
  assert.equal(record(old,0),15605)
  assert.equal(old.trials,4)
})

const origin={x:0,z:0},p={x:0,z:6}
const first:Zone={origin,yaw:0,strike:attacks.charge}
test('six different responses freeze position, leave safety pockets and respect jumping',()=>{
  const at=(i:number,x:number,z:number,y=0)=>inside(response(i,origin,p,0,first),{x,z},y)
  assert.ok(at(1,0,6)&&!at(1,3,6))
  assert.ok(at(2,5.9,6)&&!at(2,0,4)&&!at(2,6.5,6))
  assert.ok(at(3,0,6)&&!at(3,0,2)&&!at(3,0,6,.8))
  assert.ok(at(4,0,4)&&!at(4,0,-1)&&!at(4,0,1,1))
  assert.ok(at(5,4,6)&&!at(5,0,6)&&at(5,0,3,3))
  const previous={origin:{x:11,z:2},yaw:1,strike:attacks.seal}
  const mirror=response(6,origin,p,0,first,previous)
  previous.origin.x=4
  assert.ok(inside(mirror,{x:11,z:2},0)&&!inside(mirror,previous.origin,0))
  assert.equal(mirror.strike.shape,'disk')
  assert.equal(response(6,origin,p,0,first).strike.shape,'lane')
  assert.throws(()=>response(0,origin,p,0,first),RangeError)
})

test('only an imminent hit can be countered. Interrupts, evasions and impacts each consume a warning once',()=>{
  let perfect=0,damage=0
  const position=new T.Vector3(0,2,6)
  const game={world:{land:village},here:1,motor:{position},effects:{burst(){}}}
  const fight={game,altitude:0,signal(){},perfect(){perfect++},hurt(){damage++},soundAt(){}}
  const boss={position:new T.Vector3(),root:new T.Group(),fight,yaw:0,phase:1,zone:first} as unknown as Enemy
  const r=new Refrain(boss)
  r.start(position)
  assert.equal(r.sign.mesh.material.uniforms.answer.value,true)
  assert.equal(r.dodge(),false)
  r.step(.996)
  position.x=5
  assert.equal(r.dodge(),false)
  position.x=0
  assert.equal(r.dodge(),true)
  assert.equal(r.dodge(),false)
  r.step(4)
  assert.deepEqual([perfect,damage,r.pending,r.sign.mesh.visible],[1,0,false,false])
  r.start(position)
  r.clear()
  r.step(3)
  assert.equal(damage,0)
  r.start(position)
  r.step(1.19)
  assert.equal(damage,0)
  r.step(.02)
  r.step(.02)
  assert.deepEqual([perfect,damage,r.pending,r.sign.mesh.visible],[1,1,false,false])
})

function study(actor:ReturnType<typeof sigmaArt>,compact:boolean){
  const {root}=actor
  actor.detail!(compact)
  const mesh=root.getObjectByProperty('type','SkinnedMesh') as T.SkinnedMesh
  const g=mesh.geometry,{start,count}=g.drawRange
  const bone=(name:string)=>root.getObjectByName(name)!
  const joint=(i:number)=>mesh.skeleton.bones[g.attributes.skinIndex.getX(i)].name
  const ids=[...new Set(g.index!.array.subarray(start,start+count))]
  const part=(name:string)=>ids.filter(i=>joint(i)===name)
  const point=(i:number)=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
  return {mesh,g,bone,joint,ids,part,point}
}

test('西格瑪奶蛙 keeps his knuckles under his chin and his palm under the elbow, including the summit turn',()=>{
  for(const compact of [false,true]){
    const actor=sigmaArt(),{mesh,bone,joint}=study(actor,compact)
    // Measure the overlap of actual surfaces along a ray through each
    // contact. Neither a nearby joint nor a cuff counts as a finger.
    const ray=new T.Raycaster()
    assert.ok(mesh.material instanceof T.Material)
    mesh.material.side=T.DoubleSide
    function overlap(space:string,start:T.Vector3,dir:T.Vector3,hand:string,skin:string){
      const frame=bone(space)
      ray.set(frame.localToWorld(start),dir.transformDirection(frame.matrixWorld))
      const hits=ray.intersectObject(mesh)
      const depths=(name:string)=>hits.filter(h=>joint(h.face!.a)===name).map(h=>h.distance)
      const fingers=depths(hand), surface=depths(skin)[0]
      assert.ok(fingers[0]<surface,'the hand must remain exposed')
      return Math.max(...fingers)-surface
    }
    for(const pose of [{},{stance:'proud',look:.22},{stance:'proud',look:.22,glance:1},{stance:'ponder'},{stance:'talk',mouth:1}] as const){
      for(let i=0;i<6;i++){
        actor.animate(.34,pose)
        actor.root.updateMatrixWorld(true)
        // The index, rather than the bottom of a clenched fist, now
        // carries the jaw. Probe two points under the moving chin.
        for(const x of [-.095,-.05]){
          const chin=overlap('head',new T.Vector3(x,.32-.027*(pose.mouth??0),1),
            new T.Vector3(0,0,-1),'hand.-1','body')
          assert.ok(chin>-.003&&chin<.031,'chin contact '+chin)
        }
        const palm=overlap('body',new T.Vector3(-.401,-.45,.763),
          new T.Vector3(0,1,0),'hand.1','arm.-1')
        assert.ok(palm>.005&&palm<.06,'elbow support '+palm)
      }
    }
    disposeTree(actor.root)
  }
})

test('the guard unfolds smoothly through the intermediate running stride and releases for a punch',()=>{
  const actor=sigmaArt(),{point,bone,part}=study(actor,false)
  const hand=bone('hand.1'),last=new T.Vector3(),current=new T.Vector3()
  const fingers=part('hand.-1')
  for(let i=0;i<100;i++){
    actor.animate(1/30,{speed:4.35})
    actor.root.updateMatrixWorld(true)
    hand.getWorldPosition(current)
    if(i>10)assert.ok(current.distanceTo(last)<.18,'wrist flipped during a nod')
    assert.ok(fingers.every(j=>point(j).y>0),'bracing hand hit the floor')
    last.copy(current)
  }
  actor.animate(.9,{punch:1})
  assert.ok(hand.getWorldPosition(current).z>1)
  disposeTree(actor.root)
})

test('小奶蛙 balances over a planted foot, shows the opposite sole and waves in two beats',()=>{
  for(const compact of [false,true]){
    const actor=littleArt(),{point,bone,part}=study(actor,compact)
    const left=part('boot.-1'),right=part('boot.1')
    const floor=(ids:number[])=>Math.min(...ids.map(i=>point(i).y))
    const pos=(name:string)=>bone(name).getWorldPosition(new T.Vector3())
    let raised=0,answered=false,smile=false
    let low=Infinity,high=-Infinity
    for(let i=0;i<94;i++){
      actor.animate(.05,{})
      actor.root.updateMatrixWorld(true)
      const gaze=bone('gaze.1').position.x
      low=Math.min(low,gaze)
      high=Math.max(high,gaze)
      assert.ok(Math.abs(floor(left))<.012)
      const sole=new T.Vector3(0,-1,0).transformDirection(bone('boot.1').matrixWorld)
      const wave=pos('hand.-1').y-pos('hand.1').y
      if(sole.z>.86&&floor(right)>.12){
        raised++
        assert.ok(pos('body').x<-.085&&pos('boot.1').z>.31)
        if(wave>.19&&pos('blink.1').y-pos('blink.-1').y>.06)smile ||= bone('mouth').position.y<.01
      }
      if(raised&&floor(right)<.01&&wave<-.29)answered=true
    }
    assert.ok(raised>=18,'hold the high step for at least 0.9 seconds')
    assert.ok(smile&&answered,'a tilted grin, then a wave with the other hand')
    assert.ok(high-low>.025,'look across the path')
    disposeTree(actor.root)
  }
})

test('the bare silhouettes keep a low round belly and a tapered chest, with the dial inside the shoulders',()=>{
  for(const art of [littleArt,sigmaArt]){
    const actor=art(),{mesh,g,ids,joint,part}=study(actor,false)
    const carried:[number,number][]=g.userData.carry
    const prop=(i:number)=>carried.some(([a,b])=>i>=a&&i<b)
    const p=g.attributes.position
    const halfWidth=(vertices:number[])=>Math.max(...vertices.map(i=>Math.abs(p.getX(i))))
    const body=part('body').filter(i=>!prop(i))
    const width=(y:number)=>halfWidth(body.filter(i=>Math.abs(p.getY(i)-y)<.04))
    assert.ok(ids.some(prop))
    for(const i of ids){
      if(/^(hand|leg|boot|gaze|elbow)\./.test(joint(i)))assert.ok(!prop(i))
      if(/^(ribbon|dial|clock)/.test(joint(i)))assert.ok(prop(i))
      if(joint(i).startsWith('wrist.')){
        // The final row of skin bridges the cuff to the turned palm.
        const second=g.attributes.skinIndex.getY(i)
        assert.equal(prop(i),!mesh.skeleton.bones[second].name.startsWith('hand.'))
      }
    }
    assert.ok(g.hasAttribute('finish'))
    if(art===sigmaArt){
      assert.ok(width(1.4)>1.65*width(.68))
      assert.ok(halfWidth(part('dial'))<width(1.4)*.86)
    }else{
      assert.ok(width(.51)>1.2*width(1.2))
      assert.ok(!g.hasAttribute('mark'),'the tummy is a gradient')
    }
    disposeTree(actor.root)
  }
})
