import {decodePrint,encodePrint} from './jpeg.ts'

const name='milky-odyssey:postcards'
const shelf='prints'
const sites=7
type Receipt='saved'|'occupied'|'temporary'
export type PackedPrint={site:number;jpeg:string}

function checkScope(scope:string){
  if(typeof scope!=='string'||!/^[0-9a-f]{24}$/.test(scope))throw Error('Invalid album')
}
function validSite(id:number){
  return Number.isInteger(id)&&id>=0&&id<sites
}

/** Some WebKit stores accept typed bytes but reject a Blob. Store the
 * JPEG itself and only use a Blob when displaying or downloading it.
 * Resolve on transaction commit, never request success. */
function transaction(mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest|void):Promise<unknown>{
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open(name,1)
    let blocked=false
    open.onupgradeneeded=()=>open.result.createObjectStore(shelf)
    open.onerror=()=>reject(open.error)
    open.onblocked=()=>{blocked=true;reject(new Error('Album unavailable'))}
    open.onsuccess=()=>{
      const db=open.result
      let tx:IDBTransaction|undefined
      try{
        if(blocked)return
        tx=db.transaction(shelf,mode)
        const request=run(tx.objectStore(shelf))
        tx.oncomplete=()=>resolve(request?.result)
        tx.onabort=()=>reject(tx?.error??Error('Album unavailable'))
      }catch(error){
        // A synchronous exception after queuing some writes must also
        // roll back the entire batch.
        tx?.abort()
        reject(error)
      }finally{db.close()}
    }
  })
}

export function unpackPrints(input:unknown):Map<number,ArrayBuffer>{
  if(!Array.isArray(input)||input.length>sites)throw Error('Invalid prints')
  const prints=new Map<number,ArrayBuffer>()
  for(const entry of input){
    if(!entry||typeof entry!=='object'||Array.isArray(entry)||Object.keys(entry).length!==2||
      !Object.hasOwn(entry,'site')||!Object.hasOwn(entry,'jpeg')||
      !validSite(entry.site)||prints.has(entry.site))throw Error('Invalid print')
    prints.set(entry.site,decodePrint(entry.jpeg))
  }
  return prints
}

export async function installPrints(scope:string,prints:ReadonlyMap<number,ArrayBuffer>):Promise<void>{
  checkScope(scope)
  if(!prints.size)return
  await transaction('readwrite',store=>{
    // Check in the same transaction so even disjoint site lists can't
    // be combined by two imports that chose the same scope.
    const existing=store.count(IDBKeyRange.bound([scope,0],[scope,sites-1]))
    existing.onsuccess=()=>{if(existing.result)store.transaction.abort()}
    for(const [id,bytes] of prints){
      if(!validSite(id))throw Error('Invalid site')
      store.add(bytes,[scope,id])
    }
  })
}

export async function erasePrints(scope:string):Promise<void>{
  checkScope(scope)
  await transaction('readwrite',store=>{
    for(let id=0;id<sites;id++)store.delete([scope,id])
  })
}

export class Prints{
  private temporary=new Map<number,Blob>()
  constructor(private scope=''){
    if(scope!=='')checkScope(scope)
  }
  private key(id:number){return this.scope?[this.scope,id]:id}
  async read(id:number){
    if(this.temporary.has(id))return this.temporary.get(id)
    try{
      const saved=await transaction('readonly',store=>store.get(this.key(id)))
      if(saved instanceof ArrayBuffer&&saved.byteLength)return new Blob([saved],{type:'image/jpeg'})
      if(saved instanceof Blob&&saved.type==='image/jpeg')return saved
    }catch{/* The local stamp and letter still open without a photo. */}
  }
  async keep(id:number,print:Blob,replace=false):Promise<Receipt>{
    if(!replace&&this.temporary.has(id))return 'occupied'
    try{
      const bytes=await print.arrayBuffer(),key=this.key(id)
      // Atomic first insertion protects a photo made by another tab
      // between taking this picture and the end of JPEG compression.
      await transaction('readwrite',store=>replace?store.put(bytes,key):store.add(bytes,key))
      this.temporary.delete(id)
      return 'saved'
    }catch(error){
      if(!replace&&error instanceof DOMException&&error.name==='ConstraintError')return 'occupied'
      this.temporary.set(id,print)
      return 'temporary'
    }
  }
  async pack(ids:readonly number[]):Promise<PackedPrint[]>{
    const packed:PackedPrint[]=[]
    for(const site of new Set(ids)){
      if(!validSite(site))continue
      const print=await this.read(site)
      if(!print)continue
      try{packed.push({site,jpeg:await encodePrint(print)})}
      catch{/* An unreadable print shouldn't prevent saving the journey. */}
    }
    return packed
  }
}
