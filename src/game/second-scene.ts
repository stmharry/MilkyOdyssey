import * as T from 'three'
import { disposeTree } from '../art/mesh.ts'
import { heroShadow } from '../art/sole.ts'
import { smooth } from '../engine/math.ts'
import { articulation } from '../engine/voice.ts'
import { daisHeight } from '../art/second-timer.ts'
import { createActor,taller } from './souls.ts'
import type { Framing } from './framing.ts'
import type { Line,Stage } from './director.ts'
import type { Expedition } from './expedition.ts'

/** A family photograph with one second of spare time. Put the actors
 * on either side of the real device. The saved party stays where it was. */
export class SecondScene implements Stage {
  private pair=new T.Group()
  private eye=new T.Vector3()
  private at=new T.Vector3()
  private anchor=new T.Vector3()
  private cast=(['frog','sigma'] as const).map((role,i)=>{
    const actor=createActor(role),feet=heroShadow(()=>actor)
    const x=i?1.19:-1.15
    actor.root.position.set(x,.012,-.83)
    actor.root.rotation.y=i?-.744:.74
    feet.scale.copy(actor.root.scale)
    feet.position.set(x,.026,-.83)
    this.pair.add(actor.root,feet)
    actor.animate(.25,{})
    return {actor,role,feet}
  })
  constructor(r:Expedition,site:T.Object3D){
    this.pair.position.copy(site.position)
    this.pair.rotation.y=site.rotation.y
    for(const {actor,feet} of this.cast){
      const p=actor.root.position.clone().applyQuaternion(this.pair.quaternion).add(site.position)
      const h=r.g.world.land.floor(p.x,p.z)-site.position.y
      actor.root.position.y+=h
      feet.position.y=actor.root.position.y+.024
    }
    r.root.add(this.pair)
  }
  frame(view:T.PerspectiveCamera,l:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    const {eye,at,pair}=this
    const drift=reduced?0:Math.exp(-age*1.12)
    const thin=view.aspect<1.21
    pair.visible=l.shot!=='prop'
    if(!pair.visible){
      // The counter has its own cutaway. Keep the dial and both shoes
      // above the choices even when a reply wraps to a third line.
      eye.set(.47+.125*drift,daisHeight+.793,(l.choices?2.61:2.08)+.16*drift)
      at.set(0,daisHeight+.475,.08)
      view.fov=thin?50:36
      view.position.copy(pair.localToWorld(eye))
      view.lookAt(pair.localToWorld(at))
      framing.fit(view,pair.position,pair.rotation.y,[daisHeight+.989,.021,daisHeight,.21])
      view.updateProjectionMatrix();view.updateMatrixWorld()
      return {distance:eye.distanceTo(at),aperture:.63}
    }
    const rest=l.shot==='release'
    const cue=rest?(reduced?1:smooth(.1,.43,age)*(1-smooth(.77,1.14,age))):0
    for(const {actor,role} of this.cast){
      const speaks=l.actor===role&&!l.silent
      actor.animate(dt,{
        halt:role==='sigma'?cue:0,
        look:role==='frog'?.21:-.26,
        stance:speaks?'talk':'ponder',
        mouth:speaks?articulation(age,role):0,
      })
    }
    const wide=l.shot==='far'||rest||!l.actor
    const {actor,role}=this.cast[l.actor==='sigma'?1:0]
    const speaker=actor.root
    if(wide){
      eye.set(.16+drift*.19,1.87,(thin?7.81:4.89)+.31*drift)
      at.set(0,1.11,-.44)
      view.fov=43
    }else{
      const s=role==='sigma'?1:-1
      const {x,y,z}=speaker.position,h=y+taller(role)
      eye.set(x-s*1.32,h+.032,z+2.38+.24*drift)
      at.set(x-s*.25,h-.061,z+.24)
      view.fov=thin?51:34
    }
    view.position.copy(pair.localToWorld(eye))
    view.lookAt(pair.localToWorld(at))
    if(wide)framing.fit(view,pair.position,pair.rotation.y,[2.6,0,.43,1.68])
    else{
      speaker.getWorldPosition(this.anchor)
      this.anchor.y+=taller(role)
      framing.face(view,role,this.anchor,pair.rotation.y+speaker.rotation.y)
    }
    view.updateProjectionMatrix()
    view.updateMatrixWorld()
    return {distance:eye.distanceTo(at),aperture:wide?.26:.65}
  }
  dispose(){disposeTree(this.pair)}
}
