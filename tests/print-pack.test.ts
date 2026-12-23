import {strict as assert} from 'node:assert'
import test from 'node:test'
import {erasePrints,installPrints,Prints,unpackPrints} from '../src/photo/prints.ts'

const scope='0123456789abcdef01234567'
const other='a'.repeat(24)

// A single gray block, with one quantization table and two single-code
// Huffman tables. Vary the frame dimensions without loading image assets.
function picture(width=1,height=1){
  const code=[1,...Array(15).fill(0),0]
  return Buffer.from([
    255,216,
    255,219,0,67,0,...Array(64).fill(1),
    255,192,0,11,8,height>>8,height&255,width>>8,width&255,1,1,17,0,
    255,196,0,38,0,...code,16,...code,
    255,218,0,8,1,1,0,0,63,0,63,
    255,217,
  ])
}
const jpeg=picture().toString('base64')
const record={site:0,jpeg}
const photo=new Blob([picture()],{type:'image/jpeg'})

test('up to seven distinct postmarks round trip as raw JPEG bytes',()=>{
  const records=Array.from({length:7},(_,site)=>({site,jpeg}))
  const result=unpackPrints(records)
  assert.equal(result.size,7)
  for(const {site} of records)assert.deepEqual(Buffer.from(result.get(site)!),picture())
  assert.equal(unpackPrints([]).size,0)
  assert.equal(unpackPrints([{site:6,jpeg:picture(1920,1920).toString('base64')}]).size,1)
})

test('invalid rows, duplicate sites and noncanonical base64 reject the entire album',()=>{
  for(const input of [null,{},record,[null],[[]],[{}],[record,record],Array(8).fill(record),
    [{...record,extra:true}],...[null,-1,7,1.5,'1',NaN].map(site=>[{site,jpeg}])]){
    assert.throws(()=>unpackPrints(input))
  }
  assert.ok(jpeg.endsWith('k='))
  for(const bad of [0,null,'','?','data:image/jpeg;base64,'+jpeg,jpeg+'\n',jpeg.slice(0,-1),jpeg.slice(0,-2)+'l=',
    'A'.repeat(4*Math.ceil(5*1024*1024/3)+4)]){
    assert.throws(()=>unpackPrints([record,{site:1,jpeg:bad}]))
  }
})

test('5 MiB is inclusive even when one extra byte has the same base64 length',()=>{
  // Pad with JPEG comment segments up to the exact byte limit.
  const padded=(size:number)=>{
    const bytes=Buffer.alloc(size),image=picture()
    image.copy(bytes,0,0,2)
    const end=size-image.length+2
    for(let i=2;i<end;){
      const length=Math.min(end-i,65536)
      bytes.writeUInt16BE(0xfffe,i)
      bytes.writeUInt16BE(length-2,i+2)
      i+=length
    }
    image.copy(bytes,end,2)
    return [{site:2,jpeg:bytes.toString('base64')}]
  }
  const max=5*1024*1024
  assert.equal(unpackPrints(padded(max)).get(2)?.byteLength,max)
  assert.throws(()=>unpackPrints(padded(max+1)))
})

test('rejects wrong format, truncation, bogus segments, trailing data and unsafe frame sizes',()=>{
  const badLength=picture()
  badLength[4]=255
  for(const bytes of [Buffer.from('text'),Buffer.from([255,216,255,217]),badLength,
    picture().subarray(0,-2),Buffer.concat([picture(),picture()]),picture(0),picture(1,0),
    picture(1921),picture(1,1921)]){
    assert.throws(()=>unpackPrints([{site:1,jpeg:bytes.toString('base64')}]))
  }
})

test('a copy scope can never alias the primary shelf',async()=>{
  for(const invalid of ['','a'.repeat(23),'a'.repeat(25),scope.toUpperCase(),'z'.repeat(24)]){
    if(invalid)assert.throws(()=>new Prints(invalid))
    await assert.rejects(installPrints(invalid,new Map()),/Invalid album/)
    await assert.rejects(erasePrints(invalid),/Invalid album/)
  }
})

test('unavailable storage allows empty imports and exporting temporary prints',async()=>{
  const prints=new Prints(scope)
  await installPrints(scope,new Map())
  await assert.rejects(installPrints(scope,unpackPrints([record])))
  assert.equal(await prints.keep(0,photo),'temporary')
  assert.equal(await prints.keep(0,photo),'occupied')
  assert.equal(await prints.read(0),photo)
  assert.deepEqual(await prints.pack([6,0,0]),[record])
  assert.deepEqual(await new Prints().pack([0]),[])
})

test('numeric originals and copy keys stay isolated through first insert, rollback and deletion',async t=>{
  // Node has no IndexedDB. Stage writes until commit and emulate the
  // constraint error returned by an add on an occupied key.
  let rows=new Map<string,ArrayBuffer>()
  function transaction(){
    const pending=new Map(rows)
    let aborted=false
    const tx={
      error:null as DOMException|null,
      onabort:()=>{},oncomplete:()=>{},
      abort(){aborted=true},
      objectStore:()=>({
        transaction:tx,
        count([lower,upper]:[string,string]){
          const result=[...rows.keys()].filter(key=>lower<=key&&key<=upper).length
          const request={result,onsuccess:()=>{}}
          queueMicrotask(()=>request.onsuccess())
          return request
        },
        get(key:IDBValidKey){return {result:pending.get(JSON.stringify(key))}},
        put(bytes:ArrayBuffer,key:IDBValidKey){pending.set(JSON.stringify(key),bytes)},
        add(bytes:ArrayBuffer,key:IDBValidKey){
          if(pending.has(JSON.stringify(key))){
            tx.error=new DOMException('Occupied','ConstraintError')
            tx.abort()
          }else this.put(bytes,key)
        },
        delete(key:IDBValidKey){pending.delete(JSON.stringify(key))},
      }),
    }
    queueMicrotask(()=>queueMicrotask(()=>{
      if(aborted)tx.onabort()
      else{rows=pending;tx.oncomplete()}
    }))
    return tx
  }
  const indexedDB={open(name:string,version:number){
    assert.equal(name,'milky-odyssey:postcards')
    assert.equal(version,1)
    const open={result:{transaction,close(){}},onsuccess:()=>{}}
    queueMicrotask(()=>open.onsuccess())
    return open
  }}
  Object.assign(globalThis,{indexedDB,IDBKeyRange:{bound:(a:IDBValidKey,b:IDBValidKey)=>[JSON.stringify(a),JSON.stringify(b)]}})
  t.after(()=>{
    Reflect.deleteProperty(globalThis,'indexedDB')
    Reflect.deleteProperty(globalThis,'IDBKeyRange')
  })
  const primary=new Prints(),copy=new Prints(scope),second=new Prints(other)
  assert.equal(await primary.keep(0,photo),'saved')
  assert.ok(rows.has('0'))
  assert.equal(await copy.read(0),undefined)
  await installPrints(scope,unpackPrints([record,{site:6,jpeg}]))
  assert.ok(rows.has(JSON.stringify([scope,6])))
  assert.equal(await copy.keep(0,photo),'occupied')
  assert.equal(await second.keep(0,photo),'saved')
  const replacement=new Blob([picture(2)],{type:'image/jpeg'})
  assert.equal(await copy.keep(0,replacement,true),'saved')
  assert.deepEqual(await copy.pack([0]),[{site:0,jpeg:picture(2).toString('base64')}])
  const before=new Map(rows)
  await assert.rejects(installPrints(scope,unpackPrints([{site:1,jpeg},record])))
  await assert.rejects(installPrints(scope,unpackPrints([{site:1,jpeg}])))
  assert.deepEqual(rows,before)
  await erasePrints(scope)
  assert.deepEqual(await copy.pack([0,6]),[])
  assert.deepEqual(await primary.pack([0]),[record])
  assert.deepEqual(await second.pack([0]),[record])
  const invalid=unpackPrints([record])
  invalid.set(7,invalid.get(0)!)
  await assert.rejects(installPrints(scope,invalid))
  assert.equal(await copy.read(0),undefined)
})
