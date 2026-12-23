import * as T from 'three'
import { clamp, decay, mix, turn } from './math.ts'
import type { Collision, Motor } from './physics.ts'

export class Chase {
  yaw=0
  pitch=.305
  zoom=6.28
  focus=new T.Vector3()
  direction=new T.Vector3()
  distance=6.28
  shake=0
  private fov=52
  private lift=0
  private probe=new T.Vector3()
  private initialized=false
  constructor(readonly view:T.PerspectiveCamera){}
  cover(pos:T.Vector3,t:number) {
    const portrait=this.view.aspect<1.05
    this.view.fov=portrait?56:46
    this.view.updateProjectionMatrix()
    const d=4.85+Math.sin(t*.19)*.038
    const offset=portrait ? -.11 : Math.min(2.56,this.view.aspect*1.089)
    const yaw=portrait?.04:-.146
    this.view.position.set(pos.x-offset+Math.sin(yaw)*d,pos.y+(portrait?1.61:1.425),pos.z+Math.cos(yaw)*d)
    this.view.lookAt(pos.x-offset,pos.y+(portrait?1.78:1.188),pos.z)
    this.initialized=false
  }
  reset(yaw=0) {this.yaw=yaw;this.pitch=.285;this.initialized=false}
  orbit(dx:number,dy:number) {
    this.yaw-=dx
    this.pitch=clamp(this.pitch+dy,-.36,1.155)
  }
  follow(dt:number,hero:Motor,physics:Collision,lock?:T.Vector3,reduced=false,boss=false) {
    const p=hero.position
    const d=lock?Math.hypot(p.x-lock.x,p.z-lock.z):0
    if(lock)this.yaw=turn(this.yaw,Math.atan2(p.x-lock.x,p.z-lock.z),decay(7.5,dt))
    const tilt=lock?clamp(.275+(p.y-lock.y)*.061,.065,.56):this.pitch
    const weight=lock?Math.min(.29,1.8/Math.max(d,1)):0
    this.focus.x=mix(p.x,lock?.x??p.x,weight)
    this.focus.z=mix(p.z,lock?.z??p.z,weight)
    const desiredY=p.y+(boss?2.03:lock?1.48:1.385)
    this.focus.y=this.initialized?mix(this.focus.y,desiredY,decay(hero.grounded?19:12,dt)):desiredY
    this.direction.set(Math.sin(this.yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(this.yaw)*Math.cos(tilt))
    const ideal=this.zoom+(lock?weight*d:0)+(boss?1.42:0)
    let distance=physics.clearLength(this.focus,this.direction,ideal)
    let lift=0
    // Keep the fighter visible if a wall is directly behind a locked camera.
    if(lock&&distance<ideal*.81) {
      let best=distance
      for(const pitch of [.59,.79,1.02,1.245,1.422]) {
        this.probe.set(Math.sin(this.yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(this.yaw)*Math.cos(pitch))
        const candidate=physics.clearLength(this.focus,this.probe,ideal)
        if(candidate>best+.42){best=candidate;lift=pitch-tilt}
        if(candidate>=ideal-.06)break
      }
    }
    this.lift=this.initialized?mix(this.lift,lift,decay(lift>this.lift?19:7,dt)):lift
    if(this.lift>.005) {
      const slope=Math.min(1.43,tilt+this.lift)
      this.direction.set(Math.sin(this.yaw)*Math.cos(slope),Math.sin(slope),Math.cos(this.yaw)*Math.cos(slope))
      distance=physics.clearLength(this.focus,this.direction,ideal)
    }
    this.distance=(!this.initialized||distance<this.distance)?distance:mix(this.distance,distance,decay(8,dt))
    this.view.position.copy(this.focus).addScaledVector(this.direction,this.distance)
    this.shake=Math.max(0,this.shake-dt*.6)
    if(!reduced&&this.shake>0){
      this.view.position.x+=Math.sin(this.shake*337)*this.shake
      this.view.position.y+=Math.sin(this.shake*177)*this.shake
    }
    this.view.lookAt(this.focus)
    const wide=this.view.aspect<1?62:52
    const goal=wide+(reduced?0:Math.min(hero.speed*.33,2.6)+Math.sin(hero.roll*Math.PI)*4)
    this.fov=this.initialized?mix(this.fov,goal,decay(7,dt)):goal
    this.view.fov=this.fov;this.view.updateProjectionMatrix();this.view.updateMatrixWorld(true)
    this.initialized=true
  }
}
