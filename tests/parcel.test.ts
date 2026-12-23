import test from 'node:test'
import {strict as assert} from 'node:assert'
import {archiveKey,profileKey,selectionKey,selected,uniqueId} from '../src/game/library.ts'
import {activateCopy,collect,discardCopy,otherCopies,pack,stampsFor,unpack} from '../src/game/parcel.ts'
import {Journal,NewerSave,SAVE_KEY,SCHEMA} from '../src/game/save.ts'

class Device implements Storage{
  values=new Map<string,string>()
  fail=''
  get length(){return this.values.size}
  key(n:number){return Array.from(this.values.keys())[n]??null}
  getItem(k:string){return this.values.get(k)??null}
  setItem(k:string,v:string){if(k===this.fail)throw Error('full');this.values.set(k,v)}
  removeItem(k:string){this.values.delete(k)}
  clear(){assert.fail('never clear the origin')}
}
function full(){
  const storage=new Device(),first=new Journal(storage)
  first.data.started=true
  first.data.inventory=['reed']
  first.data.gear[0]='reed'
  first.data.flags=['chapter6','r6/meal','met']
  first.find('photo/3',9)
  first.data.times.perfect4=15246
  assert.ok(first.write())
  assert.ok(first.turnPage(2,true))
  const second=new Journal(storage)
  second.find('photo/1',9)
  second.data.settings.haptics=true
  second.data.region=2
  second.data.at={x:.61,z:3.4,yaw:-1}
  second.data.flags=['chapter6','r6/meal','met']
  assert.ok(second.write())
  assert.ok(second.turnPage(3,true))
  const third=new Journal(storage)
  third.find('photo/6',9)
  assert.ok(third.write())
  assert.ok(third.turnPage(2))
  return new Journal(storage)
}

test('a transferable backup contains both adjacent evenings, records and every available postmark',async()=>{
  const source=full()
  const series=collect(source)
  source.data.coins=12345
  const data=await pack(series,[{site:6,jpeg:'separate'}],1234).text()
  const trip=unpack(data)
  assert.equal(trip.current,2)
  assert.equal(trip.created,1234)
  assert.deepEqual(trip.journeys.map(s=>s.run),[1,2,3])
  assert.deepEqual(trip.journeys.map(s=>s.coins),[9,18,27])
  assert.deepEqual(stampsFor(trip),[1,3,6])
  const db=new Device(),old=new Journal(db)
  old.data.coins=641
  assert.ok(old.write())
  const before=db.getItem(SAVE_KEY),oldTab=new Journal(db)
  const id=uniqueId()
  activateCopy(db,old,trip,id)
  assert.equal(old.write(),true,'pagehide is inert')
  assert.equal(oldTab.write(),false)
  assert.equal(oldTab.stale,true)
  assert.equal(db.getItem(SAVE_KEY),before)
  const other=new Journal(db)
  assert.equal(other.profile,id)
  assert.deepEqual(other.data,trip.journeys[1])
  assert.equal(other.data.times.perfect4,15246)
  assert.equal(other.data.settings.haptics,true)
  assert.equal(other.archived(1)!.coins,9)
  assert.equal(other.archived(3)!.coins,27)
  assert.equal(other.turnPage(3),true)
  const third=new Journal(db)
  assert.equal(third.data.run,3)
  assert.equal(third.profile,id)
  assert.ok(third.select('',before))
  assert.equal(new Journal(db).data.coins,641)
  assert.equal(db.getItem(SAVE_KEY),before)
  assert.equal(db.getItem(archiveKey('',2)),null)
  assert.equal(db.getItem(SAVE_KEY+':backup'),null)
})

test('interrupted copy creation never changes the current journey or leaves imported archives',()=>{
  const trip=collect(full()),id=uniqueId()
  for(const at of [profileKey(id),archiveKey(id,1),archiveKey(id,3),selectionKey]){
    const db=new Device(),b=new Journal(db)
    assert.ok(b.write())
    const before=new Map(db.values)
    db.fail=at
    assert.throws(()=>activateCopy(db,b,trip,id))
    assert.deepEqual(db.values,before)
    db.fail=''
    assert.ok(b.write())
    activateCopy(db,b,trip,id)
    assert.equal(new Journal(db).data.run,2)
  }
})

test('empty originals can return, and copy removal cannot touch an active, changed or unrelated entry',()=>{
  const db=new Device(),b=new Journal(db),id=uniqueId()
  db.setItem('unrelated','keep')
  activateCopy(db,b,collect(full()),id)
  const transfer=new Journal(db),primary=otherCopies(db,id)[0]
  assert.deepEqual(primary,{id:'',raw:null,save:undefined})
  assert.equal(discardCopy(db,transfer,primary),false)
  const current=otherCopies(db,'')[0]
  assert.equal(discardCopy(db,transfer,current),false)
  assert.ok(transfer.select('',null))
  const again=new Journal(db)
  assert.equal(again.profile,'')
  assert.equal(again.data.started,false)
  assert.ok(again.write())
  const key=profileKey(id)
  db.setItem(key+':other','keep')
  db.setItem(key+':backup',current.raw!)
  db.setItem(key,JSON.stringify({...current.save,coins:77}))
  assert.equal(again.select(id,current.raw),false)
  assert.equal(discardCopy(db,again,current),false)
  assert.ok(discardCopy(db,again,otherCopies(db,'')[0]))
  assert.deepEqual([...db.values.keys()].sort(),[SAVE_KEY,selectionKey,'unrelated',key+':other'].sort())
  assert.equal(otherCopies(db,'').length,0)
})

test('a switch away and back still retires an old tab, even with identical saved bytes',()=>{
  const db=new Device(),b=new Journal(db)
  b.write()
  const idle=new Journal(db),key=db.getItem(SAVE_KEY)
  activateCopy(db,b,collect(full()),uniqueId())
  const copy=new Journal(db)
  assert.ok(copy.select('',key))
  assert.equal(db.getItem(SAVE_KEY),key)
  assert.equal(idle.checkForChanges(),true)
  assert.equal(idle.write(),false)
  assert.equal(selected(db.getItem(selectionKey)),'')
  assert.throws(()=>selected('arbitrary'))
  assert.throws(()=>profileKey('x:run:1'))
})

test('a recovered previous save can be selected again without replacing the damaged active bytes',()=>{
  const db=new Device()
  db.setItem(SAVE_KEY,'broken')
  const legacy=JSON.stringify({schema:0,frogCoins:38})
  db.setItem(SAVE_KEY+':backup',legacy)
  const b=new Journal(db),id=uniqueId()
  assert.equal(b.data.coins,38)
  activateCopy(db,b,collect(full()),id)
  const copy=new Journal(db),rows=otherCopies(db,id)
  assert.equal(rows[0].save?.coins,38)
  assert.ok(copy.select('',rows[0].raw))
  assert.equal(db.getItem(SAVE_KEY),'broken')
  assert.equal(new Journal(db).data.coins,38)
})

test('bad files, reordered or missing runs and unsupported snapshots fail at preview',async()=>{
  const text=await pack(collect(full()),[]).text(),base=JSON.parse(text)
  const [a,b,c]=base.journeys
  assert.throws(()=>unpack(text.slice(0,-3)))
  assert.throws(()=>unpack('{}'))
  for(const bad of [{format:'other'},{version:0},{current:4},{journeys:[]},{journeys:[c,b,a]},
    {journeys:[a,a,b]},{journeys:[a,c]},{journeys:[{...b,at:undefined}]},{journeys:[{...b,lead:'oops'}]},
    {prints:[{site:2}]},{prints:[{site:1},{site:1}]}])assert.throws(()=>unpack(JSON.stringify({...base,...bad})))
  assert.throws(()=>unpack(JSON.stringify({...base,version:2})),NewerSave)
  assert.throws(()=>unpack(JSON.stringify({...base,journeys:[{...b,schema:SCHEMA+1}]})),NewerSave)
})

test('a failed pause save has to reach storage before a profile switch',()=>{
  const db=new Device(),b=new Journal(db),id=uniqueId()
  const target=JSON.stringify(b.data)
  db.setItem(profileKey(id),target)
  b.data.started=true
  b.data.coins=702
  db.fail=SAVE_KEY
  assert.ok(!b.write())
  assert.ok(!b.select(id,target))
  assert.equal(db.getItem(selectionKey),null)
  db.fail=''
  assert.ok(b.select(id,target))
  assert.equal(JSON.parse(db.getItem(SAVE_KEY)!).coins,702)
  assert.equal(new Journal(db).profile,id)
})
