import assert from 'node:assert/strict'
import test from 'node:test'
import { stickScale } from '../src/engine/input.ts'
import { Haptics } from '../src/engine/haptics.ts'
import { Collision, initPhysics, Motor } from '../src/engine/physics.ts'
import { chargeReady, chargeFull, targetScore } from '../src/game/attacks.ts'
import { fresh, migrate } from '../src/game/save.ts'
import { footing, pave } from '../src/world/footing.ts'
import { village } from '../src/world/valley.ts'

test('round dead zone keeps near-axis input, normalizes the corners and rejects drift',()=>{
  const gain=stickScale(.535,.11)
  assert.equal(stickScale(.09,.1),0)
  assert.equal(stickScale(0,0),0)
  assert.ok(Math.abs(Math.hypot(.535*gain,.11*gain)-(Math.hypot(.535,.11)-.15)/.85)<1e-8)
  assert.ok(Math.abs(stickScale(-1,-1)*Math.SQRT2-1)<1e-8)
  assert.equal(stickScale(0,-1),1)
})
test('a deliberate charge swipe ignores flanking targets, while quick jabs stay generous',()=>{
  const hero={x:2,z:-3},rear={x:2.2,z:-1},flank={x:3.4,z:-3.2},front={x:1,z:-5}
  for(const p of [rear,flank]){
    assert.ok(Number.isFinite(targetScore(hero,Math.PI,p,4)))
    assert.equal(targetScore(hero,Math.PI,p,4,true),Infinity)
  }
  assert.ok(Number.isFinite(targetScore(hero,Math.PI,front,4,true)))
  assert.equal(targetScore(hero,Math.PI,front,1,true),Infinity)
  assert.ok(chargeReady>0&&chargeFull>chargeReady)
})
test('vibration stays opt-in on migration and follows the last input device',()=>{
  const old=fresh()
  assert.equal(migrate({...old,settings:{}}).settings.haptics,false)
  assert.equal(migrate({...old,settings:{haptics:'yes'}}).settings.haptics,false)
  old.settings.haptics=true
  assert.equal(migrate(old).settings.haptics,true)
  const calls:(number|Iterable<number>)[]=[]
  const h=new Haptics({vibrate:value=>{calls.push(value);return true}})
  h.select('touch');h.pulse('guard',0)
  assert.equal(calls.length,0)
  h.enabled=true
  h.pulse('hit',2);h.pulse('hit',17);h.pulse('break',18)
  h.pulse('charge',57);h.pulse('charge',78)
  h.select('keys');h.pulse('finish',138)
  h.enabled=false
  assert.deepEqual(calls,[18,38,13,0])
  const denied=new Haptics({vibrate:()=>{throw Error('unsupported')}})
  denied.select('touch');denied.enabled=true;denied.pulse('ready',0);denied.stop()
  const pad=new Haptics({} as Navigator)
  pad.enabled=true;pad.select({connected:true} as Gamepad)
  pad.pulse('guard',0);pad.disconnect()
})
test('the bridge, worn pavers, dirt, snow, sand, grass and shallows have distinct contacts',()=>{
  const land={...village},mark=pave(land)
  assert.equal(footing(land,0,3,false),'wood')
  assert.equal(footing(land,0,-7,false),'earth')
  mark(0,-7,.5,.2,Math.cos(Math.PI/2),1)
  assert.equal(footing(land,0,-6.6,false),'stone')
  assert.equal(footing(land,.42,-7,false),'earth')
  assert.equal(footing(land,19,33,false),'grass')
  assert.equal(footing({...land,id:2},2,32,false),'sand')
  assert.equal(footing({...land,id:4},2,32,false),'snow')
  assert.equal(footing({...land,id:2},2,32,true),'water')
})
test('a body blocked against a wall stops spending steps, and wading keeps a single landing',async()=>{
  await initPhysics()
  const land={...village,floor:()=>-.18}
  const collision=new Collision(land,[{x:0,y:0,z:5,width:12,height:8,depth:1}])
  try{
    const steps:string[]=[]
    const m=new Motor(collision,(e,contact)=>{if(contact)steps.push(e+'/'+contact)})
    const move={x:0,z:-1,speed:6,jump:false,jumpHeld:false,dodge:false}
    m.reset({x:0,z:10})
    for(let i=0;i<80;i++)m.update(1/60,move)
    assert.ok(steps.length>0&&steps.every(s=>s==='splash/step'))
    steps.length=0
    for(let i=0;i<150;i++)m.update(1/60,move)
    assert.deepEqual(steps,[])
    for(let i=0;i<78;i++)m.update(1/60,{...move,z:0,jump:i===0})
    assert.deepEqual(steps,['splash/land'])
  }finally{collision.dispose()}
})
