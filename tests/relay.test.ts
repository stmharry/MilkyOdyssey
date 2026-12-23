import test from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {Relay,Duet,type Foot} from '../src/game/relay.ts'
import {together} from '../src/game/resonance.ts'
import {supper} from '../src/art/supper.ts'
import {disposeTree} from '../src/art/mesh.ts'
import {roles} from '../src/game/roster.ts'

const walker=():Foot=>({position:new T.Vector3(),facing:0,velocity:new T.Vector3(5,0,0),grounded:true,roll:0})
const goal={x:12,z:0}
test('the second body replays a jump and a turn backwards, then waits for the living player',()=>{
  for(const hz of [30,60]){
    const relay=new Relay(),m=walker()
    relay.start(m,false)
    for(let i=1;i<=2*hz;i++){
      const t=i/hz
      m.position.set(5*t,Math.sin(t*Math.PI/2)*2,Math.sin(Math.PI*t))
      m.grounded=t===2;m.facing=t>1?-3.01:3.01
      relay.advance(1/hz,m,goal)
    }
    assert.equal(relay.phase,'return')
    const from=relay.echo.at.clone()
    assert.ok(from.distanceTo(m.position)<.05)
    m.position.x=16
    for(let i=0;i<hz*2;i++){
      const x=relay.echo.at.x
      relay.advance(1/hz,m,goal)
      assert.ok(relay.echo.at.x<=x+.0001)
      if(i===Math.floor(hz*.84)){
        assert.ok(relay.echo.at.y>1.96&&relay.echo.air>.9)
        assert.ok(Math.cos(relay.echo.face)>.94)
      }
    }
    assert.equal(relay.phase,'wait')
    assert.ok(relay.echo.at.length()<1e-4)
    for(let i=0;i<hz;i++)relay.advance(1/hz,m,goal)
    assert.equal(relay.charge,0)
    m.position.x=11.94
    for(let i=0;i<hz;i++)relay.advance(1/hz,m,goal)
    assert.equal(relay.phase,'solved')
    assert.equal(relay.charge,1)
  }
})

test('the time limit can be extended and a failed run leaves no extra footsteps in the tape',()=>{
  const relay=new Relay(),m=walker()
  relay.start(m,false)
  for(let i=0;i<460;i++)relay.advance(1/60,m,goal)
  assert.equal(relay.phase,'lost')
  relay.start(m,true)
  for(let i=0;i<460;i++)relay.advance(1/60,m,goal)
  assert.equal(relay.phase,'record')
  m.position.x=12;m.grounded=false
  relay.advance(1/60,m,goal)
  assert.equal(relay.phase,'record')
  m.grounded=true
  relay.advance(1/60,m,goal)
  assert.equal(relay.phase,'return')
  for(let i=0;i<312;i++)relay.advance(1/60,m,goal)
  assert.equal(relay.phase,'wait')
  m.grounded=false;relay.advance(1/60,m,goal)
  assert.equal(relay.charge,0)
})

test('three actions must actually answer the clock even with assistance',()=>{
  const d=new Duet()
  d.start()
  d.match('jump')
  for(let i=0;i<400;i++)d.advance(1/60)
  assert.equal(d.active,false)
  assert.equal(d.complete,false)
  d.start(true)
  for(const action of ['jump','roll','jab'] as const){
    let signals=0
    for(let i=0;i<160;i++)if(d.advance(1/60)==='now')signals++
    assert.equal(signals,1)
    d.match('land')
    assert.equal(d.advance(1/60),undefined)
    d.match(action)
    assert.equal(d.advance(1/60),'in')
  }
  assert.equal(d.complete,true)
  assert.equal(d.active,false)
})

test('every companion can join the time fusion and there is a bowl for every guest',()=>{
  for(const role of roles)if(role!=='sigma'){
    assert.equal(together(role,'sigma'),'sunrise')
    assert.equal(together('sigma',role),'sunrise')
  }
  const prop=supper()
  assert.equal(prop.count,roles.length)
  prop.update(4.3)
  disposeTree(prop.root)
})
