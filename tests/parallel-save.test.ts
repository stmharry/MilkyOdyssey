import {strict as assert} from 'node:assert'
import test from 'node:test'
import {fresh,Journal,SAVE_KEY,SCHEMA} from '../src/game/save.ts'

const backup=SAVE_KEY+':backup'
function store(){
  const rows=new Map<string,string>()
  return {
    rows,fail:'',blocked:false,
    getItem(key:string){
      if(this.blocked)throw new Error('blocked')
      return rows.get(key)??null
    },
    setItem(key:string,value:string){
      if(this.fail===key)throw new Error('quota')
      rows.set(key,value)
    },
  }
}
function journey(){
  const db=store(),book=new Journal(db)
  book.data.started=true
  book.mark('met')
  book.find('dew0/1',8)
  assert.ok(book.write())
  book.mark('chapter6')
  book.mark('r6/meal')
  assert.ok(book.write())
  return db
}

test('a same-run save in the same millisecond blocks stale autosaves and page turns',t=>{
  t.mock.method(Date,'now',()=>123456)
  const db=journey(),writer=new Journal(db),idle=new Journal(db),switcher=new Journal(db)
  writer.find('dew0/2',8)
  writer.data.settings.haptics=true
  assert.ok(writer.write())
  assert.equal(writer.data.updatedAt,idle.data.updatedAt)
  const before=new Map(db.rows)
  idle.mark('boss0')
  assert.equal(idle.write(),false)
  assert.equal(idle.protected,true)
  assert.match(idle.error,/分頁.*重新開啟/)
  assert.equal(idle.checkForChanges(),false)
  assert.equal(switcher.turnPage(2,true),false)
  assert.equal(switcher.error,idle.error)
  assert.equal(switcher.write(),false)
  assert.deepEqual(db.rows,before)
  assert.ok(new Journal(db).data.settings.haptics)
})

test('the first save protects a new journey from another initially empty tab',()=>{
  const db=store(),first=new Journal(db),idle=new Journal(db),late=new Journal(db)
  first.find('dew0/1',8)
  assert.ok(first.write())
  const before=new Map(db.rows)
  assert.equal(first.checkForChanges(),false)
  assert.equal(idle.checkForChanges(),true)
  assert.match(idle.error,/分頁.*重新開啟/)
  assert.equal(idle.checkForChanges(),false)
  assert.equal(idle.write(),false)
  assert.equal(late.write(),false)
  assert.deepEqual(db.rows,before)
})

test('clearing, replacing or upgrading a loaded save blocks all stale writes',()=>{
  const future=JSON.stringify({...fresh(),schema:SCHEMA+1})
  for(const raw of [null,'broken',future]){
    const db=journey(),idle=new Journal(db),writer=new Journal(db),switcher=new Journal(db)
    if(raw===null)db.rows.clear()
    else db.setItem(SAVE_KEY,raw)
    const before=new Map(db.rows)
    assert.equal(idle.checkForChanges(),true)
    assert.match(idle.error,raw===future?/更新遊戲/:/重新開啟/)
    assert.equal(idle.checkForChanges(),false)
    assert.equal(writer.write(),false)
    assert.equal(switcher.turnPage(2,true),false)
    assert.deepEqual(db.rows,before)
  }
})

test('storage checks compare the exact active text, including changes migration would discard',()=>{
  const db=journey(),idle=new Journal(db)
  const raw=db.getItem(SAVE_KEY)!
  db.setItem(backup,raw)
  assert.equal(idle.checkForChanges(),false)
  db.setItem(SAVE_KEY,JSON.stringify({...JSON.parse(raw),extra:true}))
  assert.equal(idle.checkForChanges(),true)
  assert.match(idle.error,/分頁.*重新開啟/)
  assert.equal(idle.checkForChanges(),false)
  assert.equal(idle.turnPage(2,true),false)
})

test('only the tab that switched runs can leave without a stale warning',()=>{
  const db=journey(),first=new Journal(db),idle=new Journal(db)
  assert.ok(first.turnPage(2,true))
  const before=new Map(db.rows)
  assert.equal(first.checkForChanges(),false)
  assert.ok(first.write())
  assert.ok(idle.checkForChanges())
  assert.equal(idle.error,'另一個分頁已切換旅程。請重新開啟遊戲。')
  assert.equal(idle.write(),false)
  assert.deepEqual(db.rows,before)
})

test('recovery compares the corrupt active text and preserves the usable legacy backup',()=>{
  const db=store(),legacy=JSON.stringify({schema:0,frogCoins:61})
  db.setItem(backup,legacy)
  db.setItem(SAVE_KEY,'broken')
  const book=new Journal(db),idle=new Journal(db)
  assert.equal(book.error,'已從上一份存檔復原')
  assert.equal(book.checkForChanges(),false)
  assert.equal(book.data.coins,61)
  assert.ok(book.write())
  assert.equal(db.getItem(backup),legacy)
  assert.equal(idle.write(),false)
  const repaired=db.getItem(SAVE_KEY)
  book.find('dew0/1',8)
  assert.ok(book.write())
  assert.equal(db.getItem(backup),repaired)
  assert.equal(new Journal(db).data.coins,69)
})

test('read errors and failed saves allow retry against the last successful snapshot',()=>{
  const db=journey(),book=new Journal(db)
  db.blocked=true
  assert.equal(book.checkForChanges(),false)
  assert.equal(book.write(),false)
  db.blocked=false
  book.find('dew0/2',8)
  db.fail=SAVE_KEY
  assert.equal(book.write(),false)
  assert.equal(book.error,'無法存檔，請確認裝置的可用空間。')
  assert.equal(book.checkForChanges(),false)
  db.fail=backup
  assert.ok(book.write(),'a full backup slot still allows an active save')
  assert.equal(book.error,'')
  assert.equal(new Journal(db).data.coins,16)
})
