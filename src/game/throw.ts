import {t as tr} from '../i18n/quests.ts'
import {Vector3} from 'three'
import {clamp, distance, mix, smooth, type XZ} from '../engine/math.ts'

export const stump={x:-14.08,z:34.5}
export const crease={x:-13.46,z:33.56}
export const wait={x:-15.71,z:33.4}
export const firstCatch={x:-13.68,z:26.92}

// Three throws from a natural stance. The front flower needs just a tap.
// The longer holds have generous windows, including an indefinite full hold.
export const throwTime=1.04
export const flowerbeds=[
  {id:'petal/0',get name(){return tr('daisy')},color:0xfff9dd,x:-13.46,z:29.71},
  {id:'petal/1',get name(){return tr('cosmos')},color:0xfe8791,x:-10.12,z:29.14},
  {id:'petal/2',get name(){return tr('gold')},color:0xffbe38,x:-18.65,z:28.61},
] as const
export function sight(yaw:number,held:number,to:Vector3){
  // Aim relative to the throwing mark, not the last stride. Clip the
  // edge of the fan short of the stone wall and the path to the mill.
  const angle=clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.96,1.07)
  const power=smooth(.21,throwTime,held)
  const d=mix(3.85,7.18,power)
  to.x=Math.min(-9.8,crease.x-Math.sin(angle)*d)
  to.z=crease.z-Math.cos(angle)*d
  const hit=flowerbeds.find(b=>distance(b,to)<.94)
  if(hit){to.x=hit.x;to.z=hit.z}
  return hit
}

// The twig rotates around its balance point. Keep gravity constant as the
// endpoint rises with the hill. A dog catches above the flowers, the player
// can intercept in flight or let it hit the grass and bounce.
export class Flight{
  from=new Vector3()
  to=new Vector3()
  seconds=1
  set(start:Vector3,end:Vector3,time:number){
    this.from.copy(start);this.to.copy(end);this.seconds=time
  }
  at(age:number,out:Vector3){
    const t=clamp(age/this.seconds)
    out.lerpVectors(this.from,this.to,t)
    out.y+=.5*12.8*this.seconds*this.seconds*t*(1-t)
    if(age>this.seconds){
      const dt=age-this.seconds
      out.y+=Math.max(0,dt*(1.84-6.4*dt))
    }
    return t
  }
}

export function atMark(p:XZ){return distance(crease,p)<1.36}
