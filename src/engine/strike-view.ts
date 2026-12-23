import * as T from 'three'
import {clamp,distance,heading,mix,smooth,turn} from './math.ts'
import type {Collision} from './physics.ts'

export interface StrikeFrame {
  actor:T.Vector3
  height:number
  weight:number
}

/**
 * A short two-shot, composed on top of the normal chase. Leave movement,
 * lock bearing, collision recovery and the user's orbit in the chase.
 * The simulation supplies the envelope, so the camera also holds on hit.
 */
export class StrikeView {
  yaw?:number
  amount=0
  private planned=false
  private side=0
  private ease=1
  private manual=false
  private goal=new T.Vector3()
  private eye=new T.Vector3()
  private look=new T.Vector3()
  private foot=new T.Vector3()
  private shoulder=new T.Vector3()
  private ray=new T.Vector3()
  reset(){
    this.yaw=undefined;this.amount=0
    this.planned=this.manual=false
    this.side=0
    this.ease=1
  }
  release(){
    if(this.planned)this.manual=true
  }
  private trim(physics:Collision,p:T.Vector3,room:number) {
    const ray=this.ray.subVectors(this.eye,p),length=ray.length()
    if(length<1.6)return -1
    const free=physics.clearLength(p,ray.multiplyScalar(1/length),length)
    if(free>=length-.002)return room
    const inset=length-free+.018
    this.eye.addScaledVector(ray,-inset)
    return room-inset
  }
  private visible(physics:Collision){
    // A chase lens can already be grazing a roof while the new shot is
    // clear. Come inside its edge before moving sideways. A deeper wall
    // or a blocked second sightline rules out this side altogether.
    let room=1.31
    room=this.trim(physics,this.foot,room)
    if(room<0)return false
    const left=this.trim(physics,this.shoulder,room)
    if(left<0)return false
    return left===room||this.trim(physics,this.foot,0)===0
  }
  private place(base:T.Vector3,focus:T.Vector3,to:number,lens:number,factor:number) {
    const polar=heading(focus,base)
    const pitch=Math.atan2(base.y-focus.y,distance(focus,base))
    const yaw=turn(polar,to,factor)
    const tilt=mix(pitch,.122,factor)
    // Enter and leave the turn inside the old orbit. A grazing corner
    // should not produce an abrupt change of zoom as the ray clears it.
    const tuck=smooth(0,.177,factor)*(1-smooth(.177,.91,factor))
    const length=mix(base.distanceTo(focus),lens,factor)-1.18*tuck
    this.look.lerpVectors(focus,this.goal,factor)
    this.eye.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
      .multiplyScalar(length).add(this.look)
  }
  apply(cam:T.PerspectiveCamera,focus:T.Vector3,p:T.Vector3,physics:Collision,
    shot:StrikeFrame,dt:number,shake:number){
    this.yaw=undefined;this.amount=0
    if(this.planned&&!this.side)return
    if(this.manual)this.ease=Math.max(0,this.ease-dt*5.62)
    const a=shot.weight*smooth(0,1,this.ease)
    const base=cam.position,b=shot.actor
    const rear=heading(b,p)
    const angle=heading(focus,base)-rear
    const bearing=Math.atan2(Math.sin(angle),Math.cos(angle))
    const tall=clamp((shot.height-2)/2.84)
    this.goal.lerpVectors(p,b,.448).y+=1.124+.574*tall
    this.foot.copy(p).y+=1.14
    this.shoulder.copy(b).y+=shot.height*.393
    const lens=mix(5.79,7.93,tall)
    const aim=(side:number)=>rear+side*Math.max(.923,side*bearing)
    if(!this.planned){
      this.planned=true
      // Preserve a deliberate overhead or reverse view. Keep the compact
      // portrait layout and a close shoulder camera out of this move.
      if(cam.aspect<1.22||Math.abs(bearing)>1.81||Math.abs(p.y-b.y)>1.3||
        base.distanceTo(focus)<4.81||base.y-focus.y>4.68||base.y<focus.y-.86)return
      const first=bearing>.091?1:-1
      for(const side of [first,-first]){
        if(Math.abs(aim(side)-rear-bearing)>1.024)continue
        let clear=true
        for(const k of [.12,.32,.67,1]){
          this.place(base,focus,aim(side),lens,k)
          if(!this.visible(physics)){clear=false;break}
        }
        if(clear){this.side=side;break}
      }
    }
    if(!this.side||a<=0)return
    this.place(base,focus,aim(this.side),lens,a)
    if(!this.visible(physics)){
      this.side=0
      return
    }
    this.yaw=heading(this.look,this.eye);this.amount=a
    cam.position.copy(this.eye)
    const kick=shake*a*.43
    cam.position.x+=Math.sin(shake*337)*kick
    cam.position.y+=Math.sin(shake*177)*kick
    cam.lookAt(this.look)
    cam.fov=mix(cam.fov,46.1,a)
  }
}
