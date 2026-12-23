import {strict as assert} from 'node:assert'
import test from 'node:test'
import {anotherMorning,Journal,migrate,SCHEMA,SAVE_KEY} from '../src/game/save.ts'
import {roles} from '../src/game/roster.ts'
import {hpFor} from '../src/game/attacks.ts'

function kitchen(){
  const rows=new Map<string,string>()
  const db={fail:'',getItem(k:string){return rows.get(k)??null},
    setItem(k:string,v:string){if(this.fail===k)throw new Error('quota');rows.set(k,v)}}
  const first=new Journal(db)
  Object.assign(first.data,{schema:5,started:true,region:6,coins:1314,seconds:4815,at:{x:15,z:-28,yaw:.67},
    inventory:['reed','scarf'],gear:['reed','','scarf'],skills:[2,1,5],talents:[2,0,1],bonds:{egg:7,dog:46,sigma:3},
    houses:[2,3,1],reserve:5503,fastest:50555,trials:9,times:{race:3090,clock:7110},visits:[0,1,2,3,4,5,6],party:[...roles],
    lead:'sigma',partner:'tea',flags:['met','boss0','chapter0','chapter6','r4/table','r6/meal'],found:['dew0/1','memory6/1']})
  first.write()
  return {db,first:new Journal(db)}
}

test('the next morning resets the plot, keeps progression and does not alias the earlier save',()=>{
  const {first}=kitchen()
  const before=migrate(first.data),next=anotherMorning(before)
  assert.equal(before.schema,SCHEMA)
  assert.equal(next.run,2)
  assert.ok(!next.started&&!next.region&&!next.seconds)
  for(const key of ['coins','inventory','gear','skills','talents','bonds','houses','lastIncome','reserve','trials','fastest','times','party','lead','partner','settings'] as const){
    assert.deepEqual(next[key],before[key],key)
  }
  assert.deepEqual(next.visits,[0])
  assert.deepEqual(next.flags,[])
  assert.deepEqual(next.found,[])
  next.gear[0]='';next.bonds.dog=1
  assert.equal(before.gear[0],'reed')
  assert.equal(before.bonds.dog,46)
  assert.ok(hpFor('boss',0,next.run)>hpFor('boss',0,before.run))
  assert.throws(()=>anotherMorning(next))
})

test('previous runs are playable in both directions, even after a pagehide and a stale tab write',()=>{
  const {db,first}=kitchen()
  const stale=new Journal(db)
  assert.ok(first.turnPage(2,true))
  first.write()
  assert.equal(stale.write(),false)
  const second=new Journal(db)
  assert.equal(second.data.run,2)
  assert.equal(second.canBegin,false)
  second.mark('met');second.data.coins=8;second.data.settings.music=.1
  second.write()
  assert.ok(second.turnPage(1))
  const restored=new Journal(db)
  for(const k of ['at','flags','coins','visits','found','party','lead','partner','bonds','gear','trials','times'] as const){
    assert.deepEqual(restored.data[k],first.data[k],k)
  }
  assert.equal(restored.data.settings.music,.1)
  restored.data.coins+=10
  restored.write()
  assert.equal(restored.turnPage(2,true),false,'do not overwrite an existing adventure')
  assert.ok(restored.turnPage(2))
  const next=new Journal(db)
  assert.equal(next.data.coins,8)
  assert.equal(next.archived(1)?.coins,1324)
  assert.ok(next.has('met'))
  assert.ok(!next.has('chapter6'))
})

test('a full device, unreadable archive or premature replay cannot displace a current journey',()=>{
  for(const key of [SAVE_KEY+':run:1',SAVE_KEY+':backup',SAVE_KEY]){
    const {db,first}=kitchen()
    const before=db.getItem(SAVE_KEY)
    db.fail=key
    assert.equal(first.turnPage(2,true),false)
    assert.equal(db.getItem(SAVE_KEY),before)
  }
  for(const value of ['bad',JSON.stringify({schema:SCHEMA+1,run:2}),JSON.stringify({schema:6,run:18})]){
    const {db,first}=kitchen()
    const before=db.getItem(SAVE_KEY)
    db.setItem(SAVE_KEY+':run:2',value)
    assert.equal(first.turnPage(2),false)
    assert.equal(first.turnPage(2,true),false)
    assert.equal(db.getItem(SAVE_KEY),before)
    assert.equal(db.getItem(SAVE_KEY+':run:2'),value)
  }
  const {first}=kitchen()
  first.data.flags.pop()
  assert.equal(first.canBegin,false)
  assert.equal(first.turnPage(2,true),false)
  assert.equal(first.turnPage(3),false)
})
