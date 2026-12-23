import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Incoming } from '../src/game/incoming.ts'
import { attacks,evadeWindow,type Strike,type Zone } from '../src/game/attacks.ts'
import type { Combat } from '../src/game/combat.ts'

const at=(strike:Strike):Zone=>({origin:{x:0,z:0},yaw:0,strike})
function fixture(){
  const calls:unknown[][]=[]
  const motor={dodgeCooldown:0,roll:0,diving:false,position:{x:0,z:3.7}}
  const party={fusion:{active:false},powers:{moving:false}}
  const first={wind:at(attacks.charge),delay:.35,duration:1.12}
  const refrain={zone:at(attacks.nova) as Zone|undefined,span:1.2,remaining:.49}
  const second={wind:undefined,refrain}
  const app={game:{motor,party,audio:{play(...args:unknown[]){calls.push(args)}}},foes:[first,second],
    altitude:0,active:'',slowTime:0,timeLock:0,stopped:0}
  const hit=new Incoming()
  const step=()=>hit.update(app as unknown as Combat)
  return {calls,motor,party,first,refrain,second,app,hit,step}
}

test('pick the earliest overlapping hit, even when the second voice is earlier',()=>{
  const {calls,motor,first,refrain,second,app,hit,step}=fixture()
  step()
  assert.equal(hit.source,first)
  assert.equal(hit.ready,false)
  refrain.remaining=.192
  step()
  assert.equal(hit.zone,refrain.zone)
  assert.equal(hit.source,second)
  assert.equal(hit.span,1.2)
  assert.deepEqual(calls,[['evade',0,.93]])
  app.altitude=.8
  step()
  assert.equal(hit.source,first)
  assert.equal(hit.ready,false)
  app.altitude=.01
  step()
  assert.equal(hit.ready,true)
  motor.position.z=2
  step()
  assert.equal(hit.source,first)
  motor.position.z=4
  step()
  assert.equal(hit.source,second)
  assert.equal(calls.length,1)
  refrain.zone=undefined
  first.delay=.08
  step()
  assert.equal(hit.source,first)
  assert.equal(calls.length,2)
  hit.clear()
  assert.ok(!hit.source&&!hit.ready&&!hit.zone)
})

test('a frozen or unavailable roll cannot emit a misleading cue',()=>{
  const {calls,first,party,motor,app,hit,step}=fixture()
  first.delay=evadeWindow
  step()
  assert.equal(hit.ready,false)
  first.delay-=.001
  for(const change of [{slowTime:.1},{timeLock:.1},{stopped:.1}]){
    Object.assign(app,change)
    step();assert.equal(hit.zone,undefined)
    app.slowTime=app.timeLock=app.stopped=0
  }
  for(const change of [{roll:.05},{diving:true},{dodgeCooldown:.01}]){
    Object.assign(motor,change)
    step();assert.equal(hit.ready,false)
    motor.diving=false;motor.roll=motor.dodgeCooldown=0
  }
  app.active='finish';step()
  app.active='';party.fusion.active=true;step()
  party.fusion.active=false;party.powers.moving=true;step()
  assert.equal(calls.length,0)
  party.powers.moving=false
  step();step();step()
  assert.ok(hit.ready)
  assert.equal(calls.length,1)
  first.wind=at(attacks.charge)
  step()
  assert.equal(calls.length,2)
})
