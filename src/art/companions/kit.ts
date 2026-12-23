import * as T from 'three'

/** Precompute both silhouettes for the same skinned vertices. An outfit
 * change only switches the draw range, even on the compact mesh. */
export function detachable(geometry:T.BufferGeometry,level:(compact:boolean)=>void){
  const cloth=new Uint8Array(geometry.attributes.position.count)
  for(const [lo,hi] of geometry.userData.carry)cloth.fill(1,lo,hi)
  const full=geometry.index!.array
  const plain:number[]=[]
  const marks=[full.length]
  for(const compact of [false,true]){
    level(compact)
    const {start,count}=geometry.drawRange
    for(let i=start;i<start+count;i+=3){
      if(!cloth[full[i]])plain.push(full[i],full[i+1],full[i+2])
    }
    marks.push(full.length+plain.length)
  }
  level(false)
  const combined=full instanceof Uint16Array?new Uint16Array(marks[2]):new Uint32Array(marks[2])
  combined.set(full);combined.set(plain,full.length)
  geometry.setIndex(new T.BufferAttribute(combined,1))
  let worn=true,far=false
  function detail(compact:boolean){
    far=compact
    if(worn)level(compact)
    else geometry.setDrawRange(marks[+far],marks[+far+1]-marks[+far])
  }
  function kit(show:boolean){
    worn=show
    detail(far)
  }
  return {detail,kit}
}
