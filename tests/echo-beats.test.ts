import {strict as assert} from 'node:assert'
import test from 'node:test'
import { EchoBeats,late } from '../src/game/echo-beats.ts'

test('a quick example leaves a quick echo, preserving the striking hand and delayed landing',()=>{
  const fast=new EchoBeats(),slow=new EchoBeats()
  fast.add(0,9,true);fast.add(1,9.394);fast.add(2,10.39)
  slow.add(0,1);slow.add(1,2.18);slow.add(2,5.93)
  assert.ok(fast.roll<slow.roll)
  assert.ok(fast.land<slow.land&&slow.land<2.1)
  assert.equal(fast.at(.193,false).pose.punch,-1)
  assert.equal(Math.abs(fast.at(.193,true).pose.punch),0)
  assert.equal(fast.at(.193+late,true).pose.punch,-1)
  assert.equal(slow.at(.193+late,true).pose.punch,1)
  assert.ok(fast.at(fast.land,true).lift>.52)
  assert.equal(fast.at(fast.land+late,true).lift,0)
  assert.ok(fast.at(fast.land+late+.297,true).pose.punch>.799)
  assert.equal(Math.abs(fast.at(fast.land+late+.297,false).pose.punch),0)
})

test('on reload the default demonstration also stays within the flat circle and settles',()=>{
  const demo=new EchoBeats()
  for(const child of [true,false]){
    let high=0
    for(let i=0;i<180;i++){
      const {lift,pose}=demo.at(i/60,child)
      assert.ok(lift>=0&&lift<=.674)
      if(pose.roll)assert.equal(lift,0)
      high=Math.max(high,lift)
    }
    assert.ok(high>(child?.66:.48))
    const last=demo.at(3,child)
    assert.equal(last.lift,0)
    assert.deepEqual(last.pose,{punch:0,roll:0,air:0,slam:0})
  }
})
