import {strict as assert} from 'node:assert'
import test from 'node:test'
import { OneSecond } from '../src/game/second-game.ts'

test('a whole second is one simulated second, at any frame rate',()=>{
  const timer=new OneSecond()
  for(const hz of [30,60,90,120]){
    timer.ready(false)
    timer.start()
    for(let i=0;i<hz;i++)timer.step(1/hz)
    assert.equal(timer.stop(),'caught')
    assert.equal(timer.ms,1000)
    assert.equal(timer.stop(),undefined)
    assert.equal(timer.held,false)
    timer.start()
    assert.equal(timer.phase,'landed')
  }
})

test('only one verdict per attempt, including a short tap and timeout',()=>{
  const timer=new OneSecond()
  timer.ready(false)
  for(const [ms,expected] of [[25,'short'],[849,'short'],[1151,'long'],[1801,'long']] as const){
    timer.start()
    const result=timer.step(ms/1000)??timer.stop()
    assert.equal(result,expected)
    assert.equal(timer.stop(),undefined)
    assert.equal(timer.phase,'ready')
  }
  assert.equal(timer.attempts,4)
  for(const ms of [850,1150]){
    timer.ready(false)
    timer.start()
    timer.step(ms/1000)
    assert.equal(timer.stop(),'caught')
  }
})

test('an assisted run and a well-timed signal hold until another tap',()=>{
  const timer=new OneSecond()
  for(const assist of [true,false]){
    timer.ready(assist)
    timer.start()
    timer.step(.61)
    if(!assist)timer.hold()
    for(let i=0;i<500;i++)assert.equal(timer.step(.04),undefined)
    assert.ok(timer.held&&timer.mark&&timer.ms===1000)
    assert.equal(timer.stop(),'caught')
    timer.leave()
    timer.hold()
    assert.equal(timer.held,false)
    assert.equal(timer.phase,'idle')
  }
})
