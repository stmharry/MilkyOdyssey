import type { Landmark, Prop } from '../art/contracts.ts'
import type { Arena } from '../game/combat.ts'
import { mix,smooth,type XZ } from '../engine/math.ts'
import type { Climate } from './sky.ts'
import { trail,type Land,type Route,type Wall } from './valley.ts'

export type Site=[x:number,z:number,name:string]
export type Pair=[x:number,z:number]
export type Grounds={
  back:Site  // door to the preceding province
  next:Site  // door onward, or the final escape in province 6
  seal:Site  // boss challenge dais, 7–9 m from arena center
  [key:string]:Site
}

/** Regional art owns the soil, marks and static collision. Gameplay owns
 * quests, cast, pickups and travel. All coordinates use world metres. */
export interface Region {
  land:Land
  climate:Climate
  arena:Arena
  points:Grounds
  dew:Site[]
  secrets:Site[]
  labels:Site[]
  landmark:(kind:Landmark,seed?:number)=>Prop
  // World-space props with collision for solid scenery. Core places the
  // flat 10 m radius dais and the two open portal props, facing ±Z.
  decorate:(land:Land,walls:Wall[])=>Prop[]
}

interface LandscapePlan {
  id:number
  seed:number
  spawn:XZ
  roads:Route[]
  water:number
  height:(x:number,z:number)=>number
  bank:(x:number,z:number)=>number
  // Additional clear disks prevent automatic trees and boulders.
  open?:[number,number,number][]
  arena:Arena
  arenaY:number
  points:Grounds
  dew:Site[]
  secrets:Site[]
  // For bridges or platforms only. Otherwise we wade in the shallows.
  floor?:(x:number,z:number,ground:number)=>number
}

export const at=([x,z]:Pair|Site):XZ=>({x,z})
export function sculpt(plan:LandscapePlan):Land{
  const {id,seed,spawn,roads,water,arena,points,dew,secrets,arenaY,bank}=plan
  const {x:cx,z:cz}=arena.center
  const clearings:[number,number,number][]=[
    [spawn.x,spawn.z,4],[cx,cz,12],...(plan.open??[]),
  ]
  for(const [x,z] of [...Object.values(points),...dew,...secrets])clearings.push([x,z,2.04])
  for(const [,x,z] of arena.foes)clearings.push([x,z,1.71])
  for(const [x,z] of arena.crates)clearings.push([x,z,1.42])
  function ground(x:number,z:number){
    const d=(x-cx)**2+(z-cz)**2
    if(d<=11*11)return arenaY
    const h=plan.height(x,z)
    return d>=256?h:mix(arenaY,h,smooth(11,16,Math.sqrt(d)))
  }
  return {
    id,seed,spawn,roads,water,bank,ground,lots:[],limit:46,
    floor(x,z){
      const y=ground(x,z)
      return plan.floor?plan.floor(x,z,y):Math.max(y,water-.48)
    },
    clear(x,z,pad=0){
      if(trail(roads,x,z)<pad)return true
      for(const [u,v,r] of clearings){
        const dx=x-u,dz=z-v
        if(dx*dx+dz*dz<(r+pad)**2)return true
      }
      return false
    },
  }
}
