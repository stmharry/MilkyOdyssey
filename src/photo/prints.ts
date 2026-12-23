const name='milky-odyssey:postcards'
const shelf='prints'
type Receipt='saved'|'occupied'|'temporary'

/** Some WebKit stores accept typed bytes but reject a Blob. Store the
 * JPEG itself and only use a Blob when displaying or downloading it.
 * Resolve on transaction commit, never request success. */
function transaction(id:number,bytes?:ArrayBuffer,replace=false):Promise<unknown>{
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open(name,1)
    let blocked=false
    open.onupgradeneeded=()=>open.result.createObjectStore(shelf)
    open.onerror=()=>reject(open.error)
    open.onblocked=()=>{blocked=true;reject(new Error('Album unavailable'))}
    open.onsuccess=()=>{
      const db=open.result
      try{
        if(blocked)return
        const tx=db.transaction(shelf,bytes?'readwrite':'readonly')
        const store=tx.objectStore(shelf)
        // Atomic first insertion protects a photo made by another tab
        // between taking this picture and the end of JPEG compression.
        const request=!bytes?store.get(id):replace?store.put(bytes,id):store.add(bytes,id)
        tx.oncomplete=()=>resolve(request.result)
        tx.onabort=()=>reject(tx.error)
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}
export class Prints{
  private temporary=new Map<number,Blob>()
  async read(id:number){
    if(this.temporary.has(id))return this.temporary.get(id)
    try{
      const saved=await transaction(id)
      if(saved instanceof ArrayBuffer&&saved.byteLength)return new Blob([saved],{type:'image/jpeg'})
      if(saved instanceof Blob&&saved.type==='image/jpeg')return saved
    }catch{/* The local stamp and letter still open without a photo. */}
  }
  async keep(id:number,print:Blob,replace=false):Promise<Receipt>{
    if(!replace&&this.temporary.has(id))return 'occupied'
    try{
      await transaction(id,await print.arrayBuffer(),replace)
      this.temporary.delete(id)
      return 'saved'
    }catch(error){
      if(!replace&&error instanceof DOMException&&error.name==='ConstraintError')return 'occupied'
      this.temporary.set(id,print)
      return 'temporary'
    }
  }
}
