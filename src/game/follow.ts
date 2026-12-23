import { Vector3 } from 'three'
import { clamp, decay, mix } from '../engine/math.ts'
import type { Collision } from '../engine/physics.ts'

// Measure angles from the far side of the leader. Interpolating across zero
// then takes a companion around the leader, away from the lens.
export class CompanionPath {
  private side=-1
  private singleFile=false
  private ray=new Vector3()
  private eye=new Vector3()

  target(out:Vector3,p:Vector3,yaw:number,width:number,tail:number,world:Collision,diving:boolean,snap:boolean){
    if(snap){this.side=-1;this.singleFile=false}
    const eye=this.eye.copy(p)
    eye.y=diving?p.y+.88:(world.land?.floor(p.x,p.z)??p.y)+.54
    const sin=Math.sin(yaw),cos=Math.cos(yaw),span=Math.hypot(width,tail)
    const ray=this.ray.set(this.side*cos*width+sin*tail,0,-this.side*sin*width+cos*tail).normalize()
    let reach=world.clearLength(eye,ray,span,diving)
    if(reach<1.26||this.singleFile){
      // Stay on the new shoulder after clearing a doorway. A few centimetres
      // of change at a wall edge should never send us back and forth.
      const other=out.set(-this.side*cos*width+sin*tail,0,this.side*sin*width+cos*tail).normalize()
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
