import {strict as assert} from 'node:assert'
import test from 'node:test'
import {Journal,SAVE_KEY,SCHEMA} from '../src/game/save.ts'
import {collect,pack,unpack} from '../src/game/parcel.ts'

test('unclaimed receipts stay with the original journey through recovery, NG+ and export',async()=>{
  // Finishing the original quests did not also finish their new follow-ups.
  const legacy=['r1/sprung','chapter1','r2/shared','chapter2','chapter3','r4/table',
    'r4/post','chapter4','chapter5','r6/both','chapter6','r6/meal']
  const rows=new Map([[SAVE_KEY,JSON.stringify({schema:5,started:true,region:2,
    flags:legacy,coins:81,party:['frog','fish'],bonds:{fish:7},found:['award/field-guest']})]])
  const db={getItem:(k:string)=>rows.get(k)??null,setItem:(k:string,v:string)=>{rows.set(k,v)}}
  const first=new Journal(db)
  assert.equal(first.data.schema,SCHEMA)
  assert.deepEqual(first.data.flags,legacy)

  const optional=['r3/answered','r4/delivered','r5/bless','r6/second','r2/receipt-copy']
  const pending=[...legacy,...optional]
  for(const flag of optional)first.mark(flag)
  assert.ok(first.write())
  first.mark('r2/receipt-pair')
  assert.ok(first.write())
  rows.set(SAVE_KEY,'{')
  const recovered=new Journal(db)
  assert.deepEqual(recovered.data.flags,pending)
  assert.equal(recovered.data.coins,81)
  recovered.mark('r2/receipt-pair')
  assert.ok(recovered.write())

  // Leave both slips unredeemed, start NG+, then reopen the archived run.
  const pair=new Journal(db)
  const unclaimed=[...pending,'r2/receipt-pair']
  assert.deepEqual(pair.data.flags,unclaimed)
  assert.ok(pair.turnPage(2,true))
  const next=new Journal(db)
  assert.deepEqual(next.data.flags,[])
  assert.deepEqual(next.data.found,['award/field-guest'])
  const backup=unpack(await pack(collect(next),[]).text())
  assert.deepEqual(backup.journeys.map(j=>j.flags),[unclaimed,[]])
  assert.ok(next.turnPage(1))
  const resumed=new Journal(db)
  assert.deepEqual(resumed.data.flags,unclaimed)
  assert.equal(resumed.data.coins,81)
  assert.equal(resumed.data.bonds.fish,7)
})
