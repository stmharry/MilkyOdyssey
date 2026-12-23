import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { attacks, inside, type Zone } from '../src/game/attacks.ts'
import type { Enemy } from '../src/game/enemy.ts'
import { Refrain, response } from '../src/game/refrain.ts'
import { anotherMorning, fresh, migrate } from '../src/game/save.ts'
import { Trial, bestTimes, clearRecord, earned, keys, medals, purse, record } from '../src/game/trial.ts'
import { village } from '../src/world/valley.ts'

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
