import type { Pose } from '../art/hero.ts'
import { clamp, decay, mix, smooth } from '../engine/math.ts'
import type { Adventure } from './adventure.ts'

type Move=''|'punch'|'tumble'|'flight'
const home=-.977
const beat=(t:number,a:number,b:number,c:number,d:number)=>smooth(a,b,t)*(1-smooth(c,d,t))

/** Cover-only blocking. Adventure restores the root from the motor before every draw. */
export class TitleActing {
  private side=0
  private depth=0
  private yaw=home
  private wait=0
  private action:Move=''
  private next:Move=''
  private time=0
  private egg?:SVGSVGElement
  private reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')

  reset(){
    this.side=this.depth=this.wait=this.time=0
    this.yaw=home
    this.action=this.next=''
    if(this.egg)this.egg.style.rotate=''
    this.egg=undefined
  }

  apply(g:Adventure,pose:Pose,dt:number,x:number,z:number,attack:boolean,dodge:boolean,skill:boolean){
    const root=g.hero.root
    const move=Math.hypot(x,z)
    if(attack||dodge||skill)this.next=dodge?'tumble':skill?'flight':'punch'
    // Don't cut from a headstand straight to standing. Keep the latest tap.
    if(this.next&&this.action!=='tumble'){
      this.action=this.next
      this.next=''
      this.time=0
      this.egg??=g.ui.dom.querySelector<SVGSVGElement>('.sunEgg')??undefined
    }
    if(!move&&!this.action&&!this.side&&!this.depth&&this.yaw===home){
      root.rotation.y=home
      return
    }

    const quiet=g.saveData.settings.reduced||this.reduced?.matches
    const aspect=g.display.camera.aspect
    const portrait=aspect<1.05
    // A busy pair of feet, followed by a sheepish walk back to the mark.
    let pace=0
    if(this.action)this.wait=.35
    else if(move){
      this.wait=.62
      this.side=clamp(this.side+x*dt*2.25,-1,1)
      this.depth=clamp(this.depth+z*dt*2.25,-1,1)
      pace=move
    }else if(this.wait>0)this.wait-=dt
    else{
      const distance=Math.hypot(this.side,this.depth)
      if(distance){
        const step=Math.min(1,dt*1.58/distance)
        this.side*=1-step
        this.depth*=1-step
        pace=Math.min(.65,distance*3)
      }
    }
    // Walk along the cover camera's right axis. Compensate for the
    // off-centre perspective so walking forward doesn't exit frame right.
    const room=portrait?clamp(aspect*1.5-.55,.08,.68):clamp(aspect*.73-.96,.06,.64)
    // On a short portrait screen the start button sits just below his toes.
    const reach=portrait&&this.depth>0?.11:.43
    const forward=this.depth*reach*(quiet?.65:1)
    const right=this.side*room*(quiet?.74:1)-(portrait?0:.44*forward)
    const yaw=g.display.camera.rotation.y
    root.position.x+=Math.cos(yaw)*right+Math.sin(yaw)*forward
    root.position.z+=Math.cos(yaw)*forward-Math.sin(yaw)*right
    root.position.y=g.world.land.floor(root.position.x,root.position.z)+.012
    pose.speed=pace*(quiet?1.46:2.48)
    pose.stance=pace?'walk':'ponder'
    let face=pace?-.48+.83*x:home
    const was=this.time
    this.time+=dt
    const t=this.time
    const at=(mark:number)=>was<mark&&t>=mark
    let copy=0
    if(this.action==='punch'){
      // Punch nothing. Leave the palm out long enough to check it twice.
      if(at(.255))g.audio.play('punch',.31,.56,1.24)
      if(at(1.15))g.audio.play('twig',.16,.39,1.48)
      const inspect=beat(t,.52,.86,1.59,1.86)
      pose.stance='walk'
      pose.charge=.56*beat(t,0,.18,.22,.32)
      pose.punch=(quiet?.52:portrait?.65:Math.min(.79,aspect*.48))*beat(t,.21,.34,.46,.64)
      pose.crouch=inspect
      pose.glance=1.35*inspect
      pose.look=.08*inspect
      pose.mouth=.42*beat(t,1.14,1.25,1.37,1.54)
      // Punch more towards the lens when space beside the title is tight.
      const aim=portrait?-.82:-1.23+.19*clamp(-this.side)+.42*clamp(1.72-aspect)
      face=mix(aim,-.86,inspect)
      copy=-7*beat(t,.63,.75,.86,1.05)
      if(t>=1.86)this.action=''
    }else if(this.action==='tumble'){
      // Lose nerve halfway through the somersault. Reverse every step.
      if(at(.43))g.audio.play(quiet?'step':'land',.34,.6,.86)
      if(at(1.27))g.audio.play('toss',.27,.39,.78)
      const tuck=beat(t,.12,.51,1.19,1.58)
      pose.stance='walk'
      const duck=quiet||(!portrait&&aspect<1.35)
      face=duck?-.88:(portrait?-.36:-.63)-2.94*beat(t,.47,.69,.96,1.1)
      if(duck)pose.crouch=tuck
      else pose.roll=(portrait?.5:.52)*tuck
      pose.look=.18*beat(t,.64,.76,1.37,1.55)
      copy=-11*beat(t,.8,.95,1.18,1.44)
      if(t>=1.62)this.action=''
    }else if(this.action==='flight'){
      // Two wing beats. Neither foot leaves the ground.
      if(at(.32)||at(.66))g.audio.play('toss',.32,.49,t<.62?1.21:.95)
      if(at(1.59))g.audio.play('step',.32,.49,.67)
      face=portrait?-1.27:-1.25-.38*clamp(this.side)-.54*clamp(1.85-aspect)
      pose.stance=t>.26&&t<1.63?'glide':'walk'
      pose.charge=quiet?beat(t,0,.26,.29,.68)+beat(t,1.21,1.61,1.64,1.86):
        beat(t,0,.26,.29,.48)+.62*beat(t,.56,.68,.71,.84)+beat(t,1.45,1.61,1.64,1.86)
      pose.glance=beat(t,.88,1.03,1.46,1.6)
      copy=6*beat(t,.78,.9,.97,1.09)-5*beat(t,1.09,1.19,1.21,1.4)
      if(t>=1.86)this.action=''
    }
    // Individual rotation composes with the seal's original entrance.
    if(this.egg){
      this.egg.style.rotate=copy&&!quiet?copy+'deg':''
      if(!this.action)this.egg=undefined
    }
    this.yaw=mix(this.yaw,face,decay(quiet?6:11,dt))
    if(Math.abs(this.yaw-face)<.001)this.yaw=face
    root.rotation.y=this.yaw
  }
}
