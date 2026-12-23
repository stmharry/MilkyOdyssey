import {strict as assert} from 'node:assert'
import test from 'node:test'
import {fresh,Journal,migrate,SAVE_KEY,SCHEMA} from '../src/game/save.ts'
import {together} from '../src/game/resonance.ts'

test('village progress survives the first streaming release',()=>{
  const legacy={schema:4,coins:172,started:true,flags:['met','rescued0','chapter0','post'],lead:'dog',partner:'egg',
    bonds:{dog:17,egg:8},skills:[2,1,3],talents:[1,0,2],houses:[2,3,1],inventory:['scarf','reed'],gear:['reed','','scarf'],
    at:{x:11,z:-34.25,yaw:-.84},reserve:728465,trials:4,fastest:6170,found:['dew0/5','memory0/0','boss0']}
  const current=migrate(legacy)
  assert.deepEqual(current.visits,[0])
  assert.equal(current.schema,SCHEMA)
  for(const [name,val] of Object.entries(legacy))if(name!=='schema')assert.deepEqual(current[name as keyof typeof current],val)
  assert.deepEqual(current.party,['frog','egg','dog'])
})
test('a resumed forest journey preserves all prior choices and a recoverable village backup',()=>{
  const data=new Map([[SAVE_KEY,JSON.stringify(fresh(25))]])
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}
  const journal=new Journal(store)
  const s=journal.data
  s.region=1;s.visits.push(1);s.at={x:13,z:11.32,yaw:1.3}
  journal.mark('r1/soar');journal.mark('r1/forhim')
  journal.find('memory1/1',32);journal.find('memory1/1',32)
  s.party.push('rooster');s.partner='rooster'
  assert.ok(journal.write())
  const restored=new Journal(store)
  assert.deepEqual(restored.data,s)
  assert.equal(restored.data.coins,32)
  data.set(SAVE_KEY,'broken')
  assert.deepEqual(new Journal(store).data,fresh(25))
})
test('route metadata ignores invalid indices and includes the active region exactly once',()=>{
  const s=migrate({...fresh(),visits:[null,0,-1,3.2,'3',1,1,8],region:2,times:{race:86401000,ledge:-1,unknown:2}})
  assert.deepEqual(s.visits,[0,1,2])
  assert.deepEqual(s.times,{race:86400000})
})
test('new forest fusions are independent of party order',()=>{
  for(const [id,move] of [['rooster','morning'],['trickster','compost'],['little','call']] as const){
    assert.equal(together('frog',id),move)
    assert.equal(together(id,'frog'),move)
  }
})

test('the desert adds a distinct ultimate for each new companion',()=>{
  for(const [role,move] of [['powder','amber'],['mouse','merchant'],['bean','dunes']] as const){
    assert.equal(together(role,'frog'),move)
    assert.equal(together('frog',role),move)
  }
})
