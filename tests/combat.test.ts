import { strict as assert } from 'node:assert'
import test from 'node:test'
import { attacks, hpFor, inside, nextPattern } from '../src/game/attacks.ts'
test('enemy attack geometry matches ground, lane and arc rules',()=>{
  const origin={x:1,z:-2}
  const zone=(strike:typeof attacks.bite,yaw=0)=>({origin,strike,yaw})
  assert.ok(inside(zone(attacks.bite),{x:1,z:0},0))
  assert.ok(!inside(zone(attacks.bite),{x:1,z:-3},0))
  assert.ok(!inside(zone(attacks.quake),origin,1.1))
  assert.ok(inside(zone(attacks.charge,Math.PI/2),{x:6,z:-2},.8))
  assert.ok(!inside(zone(attacks.charge),{x:6,z:-2},0))
  assert.ok(!inside(zone(attacks.nova),origin,0))
  assert.ok(inside(zone(attacks.nova),{x:1,z:3},0))
  for(let i=0;i<7;i++){
    const patterns=new Set(Array.from({length:10},(_,n)=>nextPattern('boss',i,2,n,2)))
    assert.ok(patterns.size>=3)
    assert.ok(hpFor('boss',i,2)>hpFor('boss',i,1))
  }
})
