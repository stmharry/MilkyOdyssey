import * as T from 'three'
import { clamp, mix, smooth, heading } from '../engine/math.ts'
import type { Land } from '../world/valley.ts'
import type { Adventure } from './adventure.ts'
import type { Ascent } from './powers.ts'

/** Invert a monotone rock face. Hand positions on screen and the swept
 * character route use the same fixed ladder of samples. */
export function holds(land:Land,foot:T.Vector3,top:T.Vector3){
  const route=[foot.clone()]
  const a=heading(foot,top),x=Math.sin(a),z=Math.cos(a)
  for(let i=1;i<8;i++){
    const y=mix(foot.y,top.y,i/8)
    let lo=0,hi=1
    for(let j=0;j<13;j++){
      const t=(lo+hi)*.5
      if(land.floor(mix(foot.x,top.x,t),mix(foot.z,top.z,t))>y)hi=t
      else lo=t
    }
    route.push(new T.Vector3(mix(foot.x,top.x,lo)-x*.74,y,mix(foot.z,top.z,lo)-z*.74))
  }
  route.push(top.clone())
  return route
}

/** No timers while hanging. The final step is a vault over the cornice. */
export function ascend(g:Adventure,nodes:T.Vector3[],end:(atTop:boolean)=>void):Ascent {
  const m=g.motor,f=g.fight
  const delta=new T.Vector3()
  const base=nodes[0],top=nodes[8],a=heading(base,top)
  m.reset(base,a)
  g.camera.reset(a-Math.PI+.481)
  g.camera.pitch=.07
  let step=0,dropping=false
  return {
    base,phase:0,
    advance(dt){
      if(g.input.pressed('dodge')||!g.party.has('cat'))dropping=true
      const before=step
      if(dropping)step=Math.max(0,step-11.9*dt)
      else if(g.input.held('jump'))step=Math.min(8,step+2.87*dt)
      const i=clamp(Math.floor(step),0,7)
      const u=step-i
      this.phase=step*Math.PI-.87
      const t=mix(u,smooth(0,1,u),.54)
      delta.lerpVectors(nodes[i],nodes[i+1],t)
      if(i===7){
        delta.y+=1.13*Math.sin(t*Math.PI)
        delta.x=mix(nodes[i].x,top.x,t*t)
        delta.z=mix(nodes[i].z,top.z,t*t)
      }
      delta.sub(m.position).clampLength(0,.54)
      m.physics.move(m.position,delta,false)
      m.grounded=false;m.velocity.setScalar(0);m.roll=0
      m.facing=a
      if(!dropping&&Math.floor(step)>Math.floor(before)){
        const at=nodes[Math.round(step)]
        g.audio.play('step',0,.87,.96+(i%2)*.26)
        g.effects.burst('dust',at,a,.43,0xacf5ff)
      }
      if(step===8||dropping&&step===0){
        m.grounded=true
        f.immune=Math.max(f.immune,.26)
        const ok=!dropping&&m.position.distanceTo(top)<.68
        if(!ok)m.reset(base,a)
        g.effects.burst('landing',m.position,a,.82,0xc8fdff)
        g.audio.play('land')
        // Finish before the callback saves the new resting place.
        g.party.powers.climb=undefined
        end(ok)
        return false
      }
      return true
    },
  }
}
