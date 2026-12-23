import type { Footing } from '../engine/sound/footfalls.ts'
import { trail, type Land } from './valley.ts'

type Slab={x:number,z:number,w:number,d:number,c:number,s:number}
const paving=new WeakMap<Land,Slab[]>()

/** Use the same worn flags and broken gaps that stonework actually placed.
 * Rebuild when entering a new valley, only query for a foot contact. */
export function pave(land:Land){
  const slabs:Slab[]=[]
  paving.set(land,slabs)
  return (x:number,z:number,w:number,d:number,c:number,s:number)=>slabs.push({x,z,w,d,c,s})
}

export function footing(land:Land,x:number,z:number,wet:boolean):Footing{
  if(wet)return 'water'
  if(land.id===0){
    if(Math.abs(x)<2.02&&z>=-4.3&&z<=10.3)return 'wood'
    const stones=paving.get(land)
    if(stones)for(const f of stones){
      const u=x-f.x,v=z-f.z
      if(Math.abs(u)<1.5&&Math.abs(v)<1.5&&Math.abs(u*f.c-v*f.s)<f.w&&Math.abs(v*f.c+u*f.s)<f.d)return 'stone'
    }
  }
  if(land.id===2)return 'sand'
  if(land.id===4)return 'snow'
  // The forest ford and the court in the upper city sit above the water.
  if(land.id===3||land.id===6||land.id===1&&land.floor(x,z)>land.ground(x,z)+.01)return 'stone'
  return trail(land.roads,x,z)<0?'earth':'grass'
}
