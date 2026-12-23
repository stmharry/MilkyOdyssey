import * as T from 'three'
import { clamp, decay, mix, smooth, turn } from './math.ts'
import type { Collision, Motor } from './physics.ts'

const homePitch=.139, homeZoom=7.36
export class Chase {
  yaw=0
  pitch=homePitch
  zoom=homeZoom
  focus=new T.Vector3()
  direction=new T.Vector3()
  distance=homeZoom
  shake=0
  private fov=51
  private lift=0
  private probe=new T.Vector3()
  private initialized=false
  private startPos=new T.Vector3()
  private startView=new T.Quaternion()
  private startFov=0
  private blend=1
  private lead=0
  private clearance=0
  private sightlines=new Map<T.Object3D,{height:number,radius:number}>()
  constructor(readonly view:T.PerspectiveCamera){}
  get opening(){return this.blend}
  cover(pos:T.Vector3,t:number) {
    const portrait=this.view.aspect<1.05
    this.view.fov=portrait?56:45.5
    this.view.updateProjectionMatrix()
    const d=(portrait?6.32:4.99)+Math.sin(t*.19)*.049
    const offset=portrait ? -.043 : Math.min(3.041,this.view.aspect*1.17)
    const yaw=(portrait?-.21:-.183)+.011*Math.sin(t*.161)
    this.view.position.set(pos.x-offset+Math.sin(yaw)*d,pos.y+(portrait?1.39:1.41),pos.z+Math.cos(yaw)*d)
    this.view.lookAt(pos.x-offset,pos.y+(portrait?1.579:1.202),pos.z)
    this.initialized=false
  }
  /** The opening pullback is interrupted immediately by orbit and never
   * interpolates across scenery when continuing from an existing save. */
  enter(){
    this.startPos.copy(this.view.position);this.startView.copy(this.view.quaternion)
    this.startFov=this.view.fov;this.blend=0
  }
  reset(yaw=0) {this.yaw=yaw;this.pitch=homePitch;this.initialized=false;this.blend=1;this.lift=this.lead=this.clearance=0}
  /** Short props need a line of sight to the waist as well as the focus.
   * Ease over the prop without changing the player's chosen orbit. */
  lookPast(node:T.Object3D,height:number,radius:number) {
    this.sightlines.set(node,{height,radius})
  }
  forget(node:T.Object3D){this.sightlines.delete(node)}
  private foreground(p:T.Vector3,tilt:number) {
    let offset=0
    const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw)
    const limit=this.zoom*Math.cos(tilt)
    for(const [obj,{height,radius}] of this.sightlines){
      if(!obj.visible)continue
      const dx=obj.position.x-p.x,dz=obj.position.z-p.z
      const depth=dx*sx+dz*sz
      if(depth<.18||depth>limit+radius)continue
      const side=Math.abs(dx*sz-dz*sx)
      if(side>radius+1.07)continue
      const weight=smooth(.18,.85,depth)*(1-smooth(radius*.55,radius+.94,side))
      const y=obj.position.y+height+.21-p.y-.94-.96*depth/Math.max(.4,limit)
      // The well and the stall have overhanging eaves. Lift above the
      // near roof edge while passing them instead of aiming past the post.
      const roof=height>3.2
      const edge=roof?depth-.58*radius:depth
      const angle=clamp(Math.atan2(y,Math.max(.93,edge)),0,roof?1.129:.823)
      offset=Math.max(offset,(angle-tilt)*weight)
    }
    return offset
  }
  orbit(dx:number,dy:number) {
    this.yaw-=dx
    this.pitch=clamp(this.pitch+dy,-.32,1.155)
    if(Math.abs(dx)+Math.abs(dy)>.002)this.blend=1
  }
  private ray(tilt:number,out=this.direction){
    const horiz=Math.cos(tilt)
    return out.set(Math.sin(this.yaw)*horiz,Math.sin(tilt),Math.cos(this.yaw)*horiz)
  }
  follow(dt:number,hero:Motor,physics:Collision,lock?:T.Vector3,reduced=false,boss=false) {
    const p=hero.position
    const d=lock?Math.hypot(p.x-lock.x,p.z-lock.z):0
    if(lock)this.yaw=turn(this.yaw,Math.atan2(p.x-lock.x,p.z-lock.z),decay(7.5,dt))
    const preferred=lock?clamp(.275+(p.y-lock.y)*.061,.065,.56):this.pitch
    const shift=this.foreground(p,preferred)
    this.clearance=this.initialized?mix(this.clearance,shift,decay(shift>this.clearance?13:5,dt)):shift
    const tilt=preferred+this.clearance
    const weight=lock?Math.min(.29,1.8/Math.max(d,1)):0
    this.lead=mix(this.lead,!lock&&hero.grounded&&!reduced?clamp(hero.speed*.067,0,.4):0,decay(5,dt))
    this.focus.x=mix(p.x,lock?.x??p.x,weight)-Math.sin(this.yaw)*this.lead
    this.focus.z=mix(p.z,lock?.z??p.z,weight)-Math.cos(this.yaw)*this.lead
    const horizon=mix(1.99,1.39,smooth(.16,.78,tilt))
    const desiredY=p.y+(boss?2.03:lock?1.48:mix(1.32,horizon,smooth(3.28,6.6,this.zoom)))
    const easeY=hero.grounded?17:10
    this.focus.y=this.initialized?mix(this.focus.y,desiredY,decay(easeY,dt)):desiredY
    const ideal=this.zoom+(lock?weight*d-.49:0)+(boss?1.26:0)
    let distance=physics.clearLength(this.focus,this.ray(tilt),ideal)
    let lift=0
    // Look down into tight alleys. Keep free orbit in the horizontal plane,
    // and select the shallowest ray that uncovers both the feet and the path.
    const minimum=lock?ideal*.81:Math.min(4.14,ideal*.76)
    if(distance<minimum){
      let best=distance
      for(const pitch of [.39,.61,.87,1.115,1.34,1.481,1.539]){
        if(pitch<tilt+.04)continue
        const candidate=physics.clearLength(this.focus,this.ray(pitch,this.probe),ideal)
        if(candidate>best+.26){best=candidate;lift=pitch-tilt}
        if(candidate>=minimum+.77)break
      }
    }
    const next=mix(this.lift,lift,decay(lift>this.lift?16:6.5,dt))
    this.lift=this.initialized?next:lift
    if(this.lift>.003) {
      distance=physics.clearLength(this.focus,this.ray(tilt+this.lift),ideal)
      if(distance<1.94&&lift>this.lift){
        this.lift=lift
        distance=physics.clearLength(this.focus,this.ray(tilt+lift),ideal)
      }
    }
    this.distance=(!this.initialized||distance<this.distance)?distance:mix(this.distance,distance,decay(7,dt))
    // Widen the view over the shoulder instead of intersecting the character.
    const close=1-smooth(1.18,4.36,this.distance)
    this.view.position.copy(this.focus).addScaledVector(this.direction,this.distance)
    this.shake=Math.max(0,this.shake-dt*.6)
    if(!reduced&&this.shake>0){
      this.view.position.x+=Math.sin(this.shake*337)*this.shake
      this.view.position.y+=Math.sin(this.shake*177)*this.shake
    }
    this.view.lookAt(this.focus)
    const wide=this.view.aspect<1?62:51
    const goal=wide+close*14+(reduced?0:Math.min(hero.speed*.26,2.3)+Math.sin(hero.roll*Math.PI)*3)
    this.fov=this.initialized?mix(this.fov,goal,decay(7,dt)):goal
    this.view.fov=this.fov
    if(this.blend<1&&!reduced&&!lock){
      this.blend=clamp(this.blend+dt*(hero.speed>1.6?2.92:.95))
      const a=1-smooth(0,1,this.blend)
      this.view.position.lerp(this.startPos,a)
      this.view.position.y+=Math.sin(a*Math.PI)*.33
      this.view.quaternion.slerp(this.startView,a)
      this.view.fov=mix(this.view.fov,this.startFov,a)
    }else this.blend=1
    this.view.updateProjectionMatrix();this.view.updateMatrixWorld(true)
    this.initialized=true
  }
}
