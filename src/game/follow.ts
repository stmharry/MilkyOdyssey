import { Vector3 } from 'three'
import { clamp, decay, mix } from '../engine/math.ts'
import type { Collision } from '../engine/physics.ts'

interface Travel {
  lens:Vector3
  velocity:Vector3
  height:number
  dt:number
  farSide?:number
  largeActions?:boolean
}

// Measure angles from the far side of the leader. Interpolating across zero
// then takes a companion around the leader, away from the lens.
export class CompanionPath {
  private side=-1
  private singleFile=false
  private ray=new Vector3()
  private eye=new Vector3()
  private alternate=new Vector3()
  private drift=new Vector3()
  private sight=new Vector3()
  private hold=0

  private screened(offset:Vector3,world:Collision,{lens,velocity,height}:Travel){
    // Leave time to walk around the lead before hitting a trunk sideways.
    const v=this.sight.addVectors(offset,this.drift)
    const span=v.length()
    if(span>.1&&world.solidLength(this.eye,v.normalize(),span)<span)return true
    // A shoulder can be reachable but hidden from the actual lens. Look a
    // little way into the next stride, keeping the target on the hillside.
    const x=this.eye.x+offset.x+velocity.x*.1,z=this.eye.z+offset.z+velocity.z*.1
    v.set(x,world.land.floor(x,z)+height,z).sub(lens)
    const distance=v.length()
    return world.solidLength(lens,v.normalize(),distance)<distance
  }

  target(out:Vector3,p:Vector3,yaw:number,width:number,tail:number,world:Collision,diving:boolean,snap:boolean,travel?:Travel){
    if(snap){this.side=-1;this.singleFile=false;this.hold=0}
    const eye=this.eye.copy(p)
    eye.y=diving?p.y+.88:(world.land?.floor(p.x,p.z)??p.y)+.54
    const sin=Math.sin(yaw),cos=Math.cos(yaw),span=Math.hypot(width,tail)
    // Keep the same walking radius around the lead. An enlarged action
    // pad reaches further in, so take another small step around the arc.
    const ahead=travel?.largeActions?span*.68:tail
    const inset=travel?.largeActions?Math.sqrt(span*span-ahead*ahead):width
    const first=travel?.farSide===this.side,second=travel?.farSide===-this.side
    const dx=this.side*(first?inset:width),dz=first?-ahead:tail
    const sx=-this.side*(second?inset:width),sz=second?-ahead:tail
    let ray=this.ray.set(cos*dx+sin*dz,0,-sin*dx+cos*dz)
    let other=this.alternate.set(cos*sx+sin*sz,0,-sin*sx+cos*sz)
    if(travel){
      this.hold=Math.max(0,this.hold-travel.dt)
      const across=(travel.velocity.x*cos-travel.velocity.z*sin)*.25
      this.drift.set(across*cos,0,-across*sin)
      if(!this.hold&&this.screened(ray,world,travel)&&!this.screened(other,world,travel)){
        this.side=-this.side
        const previous=ray
        ray=other
        other=previous
        this.hold=.46
      }
    }
    ray.normalize()
    let reach=world.clearLength(eye,ray,span,diving)
    // If only the slope cuts the low ray short, allow an uphill step
    // instead of steering back behind the obstacle. Solid walls still win.
    if(travel&&reach<1.26&&world.solidLength(eye,ray,span)>=span&&
      (this.hold>0||this.screened(other,world,travel))){
      eye.y+=.46
      reach=world.clearLength(eye,ray,span)
      eye.y-=.46
    }
    if(reach<1.26||this.singleFile){
      // Stay on the new shoulder after clearing a doorway. A few centimetres
      // of change at a wall edge should never send us back and forth.
      other.normalize()
      const space=world.clearLength(eye,other,span,diving)
      if(space>reach+.32){
        this.side=-this.side
        ray.copy(other)
        reach=space
      }
      const narrow=reach<(this.singleFile?1.49:1.26)
      if(narrow){
        const ahead=out.set(-sin,0,-cos)
        const room=world.clearLength(eye,ahead,span,diving)
        this.singleFile=room>reach+(this.singleFile?-.15:.15)
        if(this.singleFile){ray.copy(ahead);reach=room}
      }else this.singleFile=false
    }
    out.copy(p).addScaledVector(ray,reach)
  }

  advance(pos:Vector3,p:Vector3,goal:Vector3,yaw:number,dt:number){
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const x=pos.x-p.x,z=pos.z-p.z,dx=goal.x-p.x,dz=goal.z-p.z
    const from=Math.atan2(x*cos-z*sin,-x*sin-z*cos)
    const to=Math.atan2(dx*cos-dz*sin,-dx*sin-dz*cos)
    // Leave space for the lead to dodge sideways and keep the shoulder
    // out of the centre of the shot during a fast continuous orbit.
    const reach=Math.hypot(dx,dz)
    const radius=Math.max(Math.min(reach,1.5),mix(Math.hypot(x,z),reach,decay(14,dt)))
    const step=16*dt/Math.max(1,radius)
    const angle=clamp(from+clamp((to-from)*decay(19,dt),-step,step),-2.29,2.29)
    const lateral=radius*Math.sin(angle),depth=-radius*Math.cos(angle)
    const vx=cos*lateral+sin*depth-x,vz=-sin*lateral+cos*depth-z
    const scale=Math.min(1,18*dt/Math.max(.0001,Math.hypot(vx,vz)))
    pos.x+=vx*scale
    pos.z+=vz*scale
  }
}
