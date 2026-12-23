import * as T from 'three'
import {clamp,decay,mix} from '../../engine/math.ts'
import type {Actor} from '../contracts.ts'

// Sweep the low part of the tail as a thick ray against solid scenery.
// Beside a wall the first segment turns out to the open side. Only the
// last part of the reach is foreshortened in a completely closed corner.
export function tailClearance(joints:T.Bone[],tip:T.Bone,strike:()=>number):NonNullable<Actor['conform']>{
  const pivot=joints[0],model=pivot.parent!
  const origin=new T.Vector3(),point=new T.Vector3(),ray=new T.Vector3()
  const samples=[...joints.slice(1),tip]
  const widths=[.178,.154,.137,.089,.075]
  const fan=[.41,.78,1.13,1.43,1.72,1.94,2.15,2.37]
  let yaw=0,rise=0,reach=1,placed=false
  return (dt,field,below=false)=>{
    const free=1-strike()
    pivot.scale.set(1,1,1)
    model.updateWorldMatrix(true,false)
    const scale=point.setFromMatrixScale(model.matrixWorld)
    const horizontal=scale.z,vertical=scale.y
    if(horizontal<.034||vertical<.034||free<.01){
      yaw=rise=0
      reach=1
      return
    }
    origin.copy(pivot.position).applyMatrix4(model.matrixWorld)
    const span=1.526*horizontal
    // The centre line bows to one side even at complete rest.
    const base=pivot.rotation.y-.311
    function clear(offset:number){
      const a=base+offset
      ray.set(-Math.sin(a),0,-Math.cos(a)).transformDirection(model.matrixWorld)
      return field.solidLength(origin,ray,span)
    }
    let target=0,room=clear(0)
    let closing=false
    if(room<span){
      const side=yaw>.01?1:-1
      for(const angle of fan){
        const near=clear(side*angle)
        if(near>room){target=side*angle;room=near}
        if(room>=span)break
        const far=clear(-side*angle)
        if(far>room){
          if(Math.abs(yaw)>.19&&reach>.23){
            // Make room to change sides before crossing the blocked arc.
            if(far>=span)closing=true
          }else {target=-side*angle;room=far}
        }
        if(room>=span)break
      }
    }
    // Move along the current side before reaching for the other. Retract
    // into a tighter hook while the open route passes behind the heels.
    const change=clamp((target-yaw)*decay(15,dt),-7*dt,7*dt)
    yaw=placed?yaw+change:target
    placed=true
    let roomNow=Math.abs(yaw-target)>.008?clear(yaw):room
    if(roomNow<room&&Math.abs(yaw-target)<.56&&room>=span&&!closing){
      yaw+=clamp(target-yaw,-4*dt,4*dt)
      roomNow=clear(yaw)
    }
    const factor=Math.min(clamp(roomNow/span,.126,1),closing?Math.max(.19,reach-6.04*dt):1)
    reach=factor<reach?factor:mix(reach,factor,decay(8,dt))
    pivot.rotation.y+=yaw*free
    const length=mix(1,reach,free)
    pivot.scale.set(.659+.341*length,1,length)
    pivot.rotation.x+=.421*(1-length)
    pivot.updateWorldMatrix(false,true)
    let angle=0
    const land=field.land
    for(let i=0;i<samples.length;i++){
      point.setFromMatrixPosition(samples[i].matrixWorld)
      const {x,y,z}=point
      const floor=below?land.ground(x,z):Math.max(land.water,land.floor(x,z))
      const gap=floor+widths[i]*vertical+.071-y
      if(gap<=0)continue
      const d=Math.max(.16,Math.hypot(x-origin.x,z-origin.z))
      angle=Math.max(angle,Math.asin(clamp(gap/d,0,.87)))
    }
    rise=angle>rise?angle:mix(rise,angle,decay(11,dt))
    pivot.rotation.x+=rise*free
  }
}
