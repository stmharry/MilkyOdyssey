import * as T from 'three'
import { heroShadow } from '../art/sole.ts'
import { disposeTree } from '../art/mesh.ts'
import { articulation } from '../engine/voice.ts'
import { smooth } from '../engine/math.ts'
import { createActor } from './souls.ts'
import type { Stage,Line } from './director.ts'

/** The last roll of the duel can finish on either side of the mirror.
 * Keep the same line of sight across cuts regardless of that landing. */
export class Mirror implements Stage{
  private court=new T.Group()
  private eye=new T.Vector3()
  private at=new T.Vector3()
  private cast=(['frog','sigma'] as const).map((role,i)=>{
    const actor=createActor(role)
    const x=i?1.117:-1.117
    actor.root.position.set(x,.064,0)
    actor.root.rotation.y=i?-.962:.949
    const feet=heroShadow(()=>actor)
    feet.position.set(x,.083,0)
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
  frame(view:T.PerspectiveCamera,l:Line,dt:number,age:number,reduced:boolean){
    const {at,eye,court}=this
    const wide=l.shot==='far'
    const frog=l.actor==='frog'
    const answer=l.say==='哥。'
    const confide=l.say==='七年。'
    const breath=reduced?0:Math.exp(-age*.82)
    for(const {role,actor} of this.cast){
      const speaking=l.actor===role
      const lower=role==='sigma'&&(confide||answer)
      const glance=lower&&answer?.79:0
      actor.animate(dt,{stance:lower&&confide?'ponder':speaking?'talk':'walk',
        glance,look:role==='frog'?.087:lower?-.06+.174*(1-smooth(0,1,age)):-.179,
        mouth:speaking?articulation(age,role):0})
    }
    const narrow=view.aspect<1.19
    if(wide){
      eye.set(.46+.34*breath,2.629+breath*.153,(narrow?7.9:4.697)+breath*.47)
      at.set(0,1.147,.017)
      view.fov=44
    }else{
      const side=frog?-1:1
      // Look over the listener's shoulder, with a tighter single on the answer.
      const close=answer||confide
      const d=close?1.93:2.64
      eye.set(-side*(close?.243:1.221),frog?1.956:2.157,d+.36*breath)
      at.set(side*(close?.939:.744),frog?1.566:confide?1.82:1.736,.198)
      view.fov=narrow?51:close?35:34
    }
    view.position.copy(court.localToWorld(eye))
    view.lookAt(court.localToWorld(at))
    view.updateProjectionMatrix();view.updateMatrixWorld()
    return {distance:eye.distanceTo(at),aperture:wide?.335:.95}
  }
  dispose(){
    this.person.visible=true
    disposeTree(this.court)
  }
}
