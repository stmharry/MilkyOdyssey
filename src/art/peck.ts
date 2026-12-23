import * as T from 'three'
import { smooth } from '../engine/math.ts'
import type { Actor } from './contracts.ts'

// The lip of the arc falls below the breast. Each tap meets the same
// sloping growth ring, even when the bird swivels to reach the outer two.
export const wood={radius:1.081, surface:.5659, tilt:.467, width:.387, turns:[-.366,0,.366]}
export const taps=[.41,.89,1.41]

export function tapping(t:number){
  const [left,mid,right]=taps
  let down=0,after=0
  for(const at of taps){
    const dt=t-at
    down+=smooth(-.174,-.013,dt)-smooth(.012,.238,dt)
    after+=smooth(.035,.16,dt)-smooth(.16,.307,dt)
  }
  const turn=wood.turns[2]*(-smooth(.008,left-.14,t)+smooth(left+.114,mid-.123,t)
    +smooth(mid+.114,right-.14,t)-smooth(right+.189,right+.43,t))
  return {down,after,turn}
}

/** Animate the standing bird first. Its legs have independent pivots.
 * Settle the breast and the bill onto the wood on the same frame, then
 * let the soft part of the comb carry its momentum one beat further. */
export function scribe(bird:Actor){
  const joint=(name:string)=>bird.root.getObjectByName(name)!
  const body=joint('body'),head=joint('head'),cap=joint('comb')
  return (t:number,dt:number)=>{
    const {turn,down,after}=tapping(t)
    // Quietly interrupt the usual exaggerated single step while bent.
    bird.animate(dt,{mouth:.045})
    joint('beak').rotation.x=0
    joint('wattle').scale.y=1
    body.position.set(0,.545,0)
    body.rotation.set(.808*down-.065*after,turn,0,'YXZ')
    head.position.z=0
    head.rotation.set(.32*down-.079*after,0,.026*after)
    cap.rotation.x-=.189*down-.24*after
  }
}
