import type * as T from 'three'
import {clamp, distance, heading, smooth, turn} from '../engine/math.ts'
import {stature} from './stature.ts'
import {blows, bossSpace, targetScore} from './attacks.ts'
import type {Enemy} from './enemy.ts'
import type {Role} from './roster.ts'
import type {Motor} from '../engine/physics.ts'

const reach=4.55
// Keep room to land outside the shell, even after a short headbutt.
const clearance=.54, maxLift=1.84

/** Decide once, on the same simulation step that accepts the attack.
 * In a crowd the locked opponent gets first refusal. */
export function opening(foes:Enemy[],p:T.Vector3,facing:number,lock?:Enemy){
  let best=Infinity, choice:Enemy|undefined
  for(const foe of foes){
    if(foe.state!=='exposed'||Math.abs(foe.position.y-p.y)>3.4)continue
    const cost=targetScore(p,facing,foe.position,reach)
    if(!Number.isFinite(cost))continue
    if(foe===lock)return foe
    if(cost>=best)continue
    choice=foe;best=cost
  }
  return choice
}

// Make space for the backswing at close quarters. The motor sweeps this
// step like any other impulse, even beside a wall or at the arena rim.
export function plant(p:T.Vector3,target:Enemy) {
  const separation=target.boss?5.04:target.kind==='brute'?3.24:2.67
  return clamp((distance(p,target.position)-separation)*9.24,-17.74,5.39)
}

/** Follow the exposed moving jewel on the near side. From the flank or
 * behind, hit the shell facing the player instead of reaching through it.
 * This point is used for presentation only. Damage stays in world space. */
export function strikePoint(from:T.Vector3,foe:Enemy,out:T.Vector3,role:Role='frog') {
  const c=foe.position
  const d=Math.max(.001,distance(c,from))
  const x=(from.x-c.x)/d,z=(from.z-c.z)/d
  const side=Math.min(foe.radius*1.04,Math.max(0,d-clearance))
  const y=c.y+foe.top*.387
  const facing=x*Math.sin(foe.yaw)+z*Math.cos(foe.yaw)
  const gem=foe.core
  if(gem&&facing>.37){
    // The staggered head pitches up and back on the first frozen frame.
    // Drive through the cap so a short paw still meets the recoiling gem.
    const pad=touch[role]
    gem.localToWorld(out.set(0,0,pad?.68:.97))
    if(pad){
      const bevel=.206*foe.radius/1.86
      const height=from.y+pad[1]*stature[role]
      const rise=clamp(height-out.y,0,bevel)
      const recoil=clamp(height+maxLift-out.y,0,bevel*.6)
      out.y+=Math.max(rise,recoil)
      // Follow the near edge on an oblique approach. The jewel can
      // swing farther sideways than a short lead can turn its paw.
      const across=(out.x-c.x)*z-(out.z-c.z)*x
      const over=across-clamp(across,-.38,.38)
      out.x-=x*.32*rise+z*over
      out.z-=z*.32*rise-x*over
    }
    const dot=(from.x-out.x)*x+(from.z-out.z)*z
    const weight=pad?exposure(facing)*smooth(-.19,.08,dot):smooth(.37,.891,facing)*smooth(.18,.52,dot)
    if(weight>=1)return out
    out.multiplyScalar(weight)
    const k=1-weight
    out.x+=(c.x+x*side)*k;out.y+=y*k;out.z+=(c.z+z*side)*k
    return out
  }
  return out.set(c.x+x*side,y,c.z+z*side)
}

// Contact on the unscaled bare rig, relative to its foot point. The
// shell, paw, wing, cheek and offered palm have different spans. The two
// elastic leads solve their hands in the skeleton instead.
type Touch=[side:number,height:number,reach:number]
const touch:Record<Role,Touch|null>={
  frog:null,powder:null,egg:[0,.78,.914],dog:[.396,.812,1.345],
  rooster:[-.062,.902,.735],fish:[.119,1.02,.716],sigma:[-.55,.727,1.684],
  trickster:[-.17,.623,.661],veil:[0,.946,1.565],mouse:[-.3,.71,.642],
  little:[-.17,1.113,.55],bean:[-.246,.847,.793],cat:[.548,.839,2.097],
  rabbit:[-.214,.743,.819],soy:[-.161,1.09,.478],tea:[-.564,1.07,1.21],
  bottle:[-.488,.882,.744],
}
// Depth from the enemy's feet to the opened bezel. Game movement must
// not depend on animation, mesh detail, frame rate or the current camera.
const bezel=[3.17,2.55,2.68,2.55,3.25,2.19,2.15]
const exposure=(facing:number)=>smooth(.83,.99,facing)
export function closeStep(m:Motor,foe:Enemy,role:Role,region:number,yaw:number,t:number,dt:number){
  const pad=touch[role]
  if(!pad||t<.155)return
  if(t>=.306){m.push(yaw,0);return}
  const facing=Math.max(0,-Math.cos(yaw-foe.yaw))
  const front=foe.boss?bezel[region]:foe.kind==='brute'?1.51:foe.kind==='caster'?1.07:.98
  const shell=foe.radius*1.04
  const depth=shell+(front*facing-shell)*exposure(facing)
  const span=Math.max(clearance,Math.hypot(pad[0],pad[2])*stature[role])
  const amount=distance(m.position,foe.position)-Math.max(foe.boss?bossSpace:0,depth+span)
  const prev=smooth(.155,.306,t-dt)
  const part=(smooth(.155,.306,t)-prev)/Math.max(.001,1-prev)
  // Short leads can cover nearly 3 m in this 151 ms window at full
  // range. Keep the entire approach swept, even on the last step.
  m.push(yaw,clamp(amount*part/dt,-11,24))
}

// Small changes of weight around the capsule and a spring upward to
// higher targets. Only the visual offset follows the live joint.
export function meetStrike(role:Role,root:T.Vector3,yaw:number,point:T.Vector3,weight:number){
  const pad=touch[role]
  if(!pad||!weight)return yaw
  const scale=stature[role]
  const x=pad[0]*scale,y=pad[1]*scale,z=pad[2]*scale
  // Turn the leading paw or shoulder in before shifting the torso.
  const aim=heading(root,point)-Math.atan2(x,z)
  const twist=clamp(turn(yaw,aim,1)-yaw,-.466,.466)
  const angle=yaw+twist*weight
  const s=Math.sin(angle),c=Math.cos(angle)
  const dx=point.x-(root.x+x*c+z*s),dz=point.z-(root.z+z*c-x*s)
  const step=weight*Math.min(1,.55/Math.max(.001,Math.hypot(dx,dz)))
  root.x+=dx*step
  root.z+=dz*step
  root.y+=clamp(point.y-root.y-y,0,maxLift)*weight
  return angle
}

const {contact,duration}=blows.finish
export const windBack=(t:number)=>smooth(0,.169,t)*(1-smooth(.19,contact-.006,t))
export const drive=(t:number)=>smooth(.187,contact,t)*(1-smooth(contact+.046,duration-.042,t))
export const framing=(t:number)=>smooth(0,contact-.015,t)*(1-smooth(contact+.02,duration,t))
