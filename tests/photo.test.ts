import {strict as assert} from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import {bearing,direction,field,sight} from '../src/photo/framing.ts'
import {marked,postmark,stamps} from '../src/photo/marks.ts'
import {Journal,migrate,anotherMorning} from '../src/game/save.ts'
import {viewSites} from '../src/game/viewsites.ts'

test('postal rewards never repeat, even after migration and another morning',()=>{
  const journal=new Journal({getItem:()=>null,setItem:()=>{}})
  journal.find('dew0/1')
  journal.find('photo/99')
  for(const i of [9,2.5,-1,NaN])assert.equal(postmark(journal,i),0)
  journal.stale=true
  assert.equal(postmark(journal,0),0)
  journal.stale=false
  for(const [n,i] of [4,3,0,1,2,6,5].entries()){
    assert.equal(postmark(journal,i),n===6?63:9)
    assert.equal(postmark(journal,i),0)
    assert.equal(marked(journal.data,i),true)
    assert.equal(stamps(journal.data),n+1)
    journal.data=migrate(JSON.parse(JSON.stringify(journal.data)))
  }
  assert.equal(journal.data.coins,117)
  journal.mark('chapter6')
  journal.mark('r6/meal')
  journal.data=anotherMorning(journal.data)
  assert.equal(stamps(journal.data),7)
  assert.equal(journal.data.found.length,8)
  assert.equal(postmark(journal,2),0)
  assert.equal(journal.data.coins,117)
})

test('bearing, forward direction and viewfinder agree at each site',()=>{
  for(const [i,s] of viewSites.entries()){
    const pos=new T.Vector3(s.x,4.75,s.z)
    const at=new T.Vector3(...s.target)
    const {yaw,pitch}=bearing(pos,at)
    for(const aspect of [9/19,4/3,16/9,844/390,21/9]){
      const c=new T.PerspectiveCamera(field(1.16),aspect,.089,440)
      c.position.copy(pos)
      const look=(y:number,p:number)=>c.lookAt(direction(y,p).add(pos))
      look(yaw,pitch)
      const a=sight(c,at)
      assert.ok(a.inside&&Math.hypot(a.x,a.y)<1e-8)
      look(yaw+(i%2?.34:-.34),pitch+.125)
      assert.ok(!sight(c,at).inside)
      look(yaw+Math.PI,-pitch)
      const rear=sight(c,at)
      assert.ok(!rear.inside&&rear.edge)
      assert.ok(Number.isFinite(rear.x+rear.y))
    }
  }
})

test('optical zoom clamps the field without changing the target',()=>{
  assert.equal(field(0),field(.7))
  assert.equal(field(8),field(3))
  assert.ok(field(1)-field(3)>30)
  assert.ok(Math.abs(field(1)-48)<1e-9)
})
