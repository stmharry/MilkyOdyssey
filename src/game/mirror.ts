import * as T from 'three'
import { heroShadow } from '../art/sole.ts'
import { disposeTree } from '../art/mesh.ts'
import { articulation } from '../engine/voice.ts'
import { smooth } from '../engine/math.ts'
import type { Framing } from './framing.ts'
import { createActor, taller } from './souls.ts'
import { line,type Stage,type Line } from './director.ts'

type MirrorBeat='answer'|'confide'
export const mirrorLine=(mirrorBeat:MirrorBeat,say:string)=>({...line('sigma',say),mirrorBeat})

/** The last roll of the duel can finish on either side of the mirror.
 * Keep the same line of sight across cuts regardless of that landing. */
export class Mirror implements Stage{
  private anchor=new T.Vector3()
  private court=new T.Group()
  private eye=new T.Vector3()
  private at=new T.Vector3()
  private cast=(['frog','sigma'] as const).map((role,i)=>{
    const actor=createActor(role)
    const x=i?1.117:-1.117
    actor.root.position.set(x,.012,0)
    actor.root.rotation.y=i?-.962:.949
    const feet=heroShadow(()=>actor)
    feet.scale.copy(actor.root.scale)
    feet.position.set(x,.031,0)
    this.court.add(actor.root,feet)
    for(let j=0;j<7;j++)actor.animate(.086,{})
    return {actor,role}
  })
  constructor(private person:T.Object3D,parent:T.Object3D){
    person.visible=false
    this.court.position.copy(person.position)
    this.court.rotation.y=1.873
    parent.add(this.court)
  }
  frame(view:T.PerspectiveCamera,l:Line&{mirrorBeat?:MirrorBeat},dt:number,age:number,reduced:boolean,framing:Framing){
    const {at,eye,court}=this
    const wide=l.shot==='far'
    const frog=l.actor==='frog'
    const answer=l.mirrorBeat==='answer'
    const confide=l.mirrorBeat==='confide'
    const breath=reduced?0:Math.exp(-age*.82)
    for(const {role,actor} of this.cast){
      const speaking=l.actor===role
      const lower=role==='sigma'&&(confide||answer)
      const glance=lower&&answer?.79:0
      actor.animate(dt,{stance:lower&&confide?'ponder':speaking?'talk':'walk',
        glance,look:role==='frog'?.087:lower?-.06+.174*(1-smooth(0,1,age)):-.179,
        mouth:speaking?articulation(age,role):0})
    }
    const close=answer||confide
    const narrow=view.aspect<1.19
    const speaker=this.cast[frog?0:1].actor.root
    const mark=speaker.position.y+taller(frog?'frog':'sigma')
    if(wide){
      eye.set(.46+.34*breath,2.629+breath*.153,(narrow?7.9:4.697)+breath*.47)
      at.set(0,1.147,.017)
      view.fov=44
    }else if(frog){
      eye.set(1.766,mark+1.03,2.328+.36*breath)
      at.set(-.458,mark-.02,.198)
      view.fov=narrow?51:34
    }else{
      // Meet his eyes from below the brow when he looks down. After
      // the admission, cut back across his brother to the palm at his elbow.
      eye.set(close?-.918:-1.226,mark-(close?.31:.056),(close?1.335:2.54)+.36*breath)
      at.set(close?.849:.88,mark-(close?.365:.654),.198)
      view.fov=narrow?51:close?35:34
    }
    view.position.copy(court.localToWorld(eye))
    view.lookAt(court.localToWorld(at))
    // Protect the curled fingers during the close-up and both hands on the reverse.
    if(wide)framing.fit(view,court.position,court.rotation.y,[2.36,0,.82,.76])
    else framing.fit(view,speaker.getWorldPosition(this.anchor),court.rotation.y+speaker.rotation.y,
      frog?[2.31,.27,1.16,.7]:close?[2.36,.17,1.2,.86]:[2.36,.17,.76,.84])
    view.updateProjectionMatrix();view.updateMatrixWorld()
    return {distance:eye.distanceTo(at),aperture:wide?.335:.95}
  }
  dispose(){
    this.person.visible=true
    disposeTree(this.court)
  }
}
