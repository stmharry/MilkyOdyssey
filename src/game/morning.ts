import type * as T from 'three'
import { eggArt } from '../art/companions/egg.ts'
import { smooth } from '../engine/math.ts'
import { articulation } from '../engine/voice.ts'
import { Duet } from './duet.ts'
import type { Adventure } from './adventure.ts'
import type { Line, Stage } from './director.ts'
import type { Framing } from './framing.ts'

/** Cover the first conversation from the river side of the trail. The
 * morning light stays behind the shoulders and the bridge is in view. */
export class Morning extends Duet implements Stage {
  private shell=this.partner.root.getObjectByName('body')!
  private scarf=this.partner.root.getObjectByName('scarf.-1')!
  private hand=this.partner.root.getObjectByName('hand.-1')!
  private arm=this.partner.root.getObjectByName('arm.-1')!
  constructor(game:Adventure,guest:T.Object3D){
    super(game,guest,eggArt(),1.598,1.099,-1.716)
    this.place(0,0,.445)
    for(let i=0;i<6;i++)this.frog.animate(.082,{glance:.976})
  }
  frame(c:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    const {frog,partner:egg,court,eye,aim,anchor}=this
    const wide=line.shot==='far',hero=line.actor==='frog'
    const scarf=line.beat==='scarf',stream=line.beat==='stream'
    const repeat=scarf||stream
    const speak=articulation(age,line.actor)
    const drift=reduced?0:Math.exp(-age*.783)
    const nod=smooth(.044,.43,age)-smooth(.47,1.285,age)
    const pause=repeat?(reduced?1:smooth(.071,.656,age)):0
    frog.animate(dt,{stance:hero||!!line.choices?'ponder':'walk',look:hero?.076:-.089,glance:hero?.91:1.17,mouth:hero?speak:0})
    egg.animate(dt,{look:-.046,mouth:line.actor==='egg'?speak:0})
    // The shell tips forward from the feet. Follow the clasp down on one
    // reply and the water back towards the bridge on the other.
    this.shell.rotation.x+=-.043+.064*nod+(scarf?.199:0)*pause
    this.shell.rotation.y-=(scarf?.16:.328)*pause
    this.shell.rotation.z-=.064*nod+(scarf?.071:0)*pause
    // At the end of the beat the palm rests on the fold. Turn the
    // thumb out and keep the three fingertips clear of the shell.
    this.arm.rotation.x+=((scarf?-.625:-.51)-this.arm.rotation.x)*pause
    this.arm.rotation.z+=((scarf?-.198:-1.1)-this.arm.rotation.z)*pause
    this.arm.rotation.y+=((scarf?.58:-.18)-this.arm.rotation.y)*pause
    if(scarf)this.hand.rotation.x+=(.796-this.hand.rotation.x)*pause
    this.hand.rotation.y=scarf?-1.17*pause:0
    this.scarf.rotation.x+=.185*pause
    const narrow=c.aspect<1.12
    if(wide){
      eye.set(-1.747-.321*drift,2.111+.18*drift,(narrow?7.72:5.74)+.4*drift)
      aim.set(.762,1.124,.519)
      c.fov=narrow?53:41
    }else if(hero){
      eye.set(-1.916-.172*drift,1.894,narrow?4.632:2.829)
      aim.copy(frog.root.position).add(anchor.set(-.215,1.461,-.212))
      c.fov=narrow?50:36
    }else{
      eye.set(-.474+.092*drift,1.382+.084*drift,(narrow?3.986:2.822)+.154*drift)
      aim.set(.209,.954,.069)
      c.fov=narrow?49:36
    }
    this.look(c)
    if(wide){
      anchor.set(.71,1.331,.616)
      framing.fit(c,court.localToWorld(anchor),0,[frog.root.position.y+1.082,.61,-1.273,.14])
    }else{
      const actor=hero?frog:egg
      anchor.copy(actor.root.position)
      anchor.y+=hero?1.61:1.08
      if(repeat)framing.fit(c,court.localToWorld(anchor),actor.root.rotation.y,[.576,.055,-.56,.581])
      else framing.face(c,hero?'frog':'egg',court.localToWorld(anchor),actor.root.rotation.y)
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(aim)-(wide?.18:hero?.133:.291),aperture:wide?.23:.94}
  }
}
