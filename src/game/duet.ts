import * as T from 'three'
import { Hero } from '../art/hero.ts'
import { heroShadow } from '../art/sole.ts'
import { disposeTree } from '../art/mesh.ts'
import type { Actor } from '../art/contracts.ts'
import type { Adventure } from './adventure.ts'

/** A pair of actors in the actual village. Stage positions and shadows
 * stay local to the meeting point. The player's save and body stay put. */
export abstract class Duet {
  protected court=new T.Group()
  protected frog=new Hero()
  protected eye=new T.Vector3()
  protected aim=new T.Vector3()
  protected anchor=new T.Vector3()
  protected frogShadow=heroShadow(()=>this.frog)
  private partnerShadow=heroShadow(()=>this.partner)
  private prior:boolean

  constructor(protected game:Adventure,private guest:T.Object3D,protected partner:Actor,
    x:number,z:number,yaw:number,private paving=0){
    const {court,frog}=this
    this.prior=guest.visible
    guest.visible=false
    court.position.copy(guest.position)
    guest.parent!.add(court)
    const shadow=this.frogShadow
    frog.root.position.set(x,this.floor(x,z)+.013,z)
    frog.root.rotation.y=yaw
    shadow.position.copy(frog.root.position);shadow.position.y+=.045
    court.add(frog.root,partner.root,shadow,this.partnerShadow)
  }
  protected floor(x:number,z:number){
    const p=this.court.position
    return this.game.world.land.floor(x+p.x,z+p.z)-p.y+this.paving
  }
  protected place(x:number,z:number,yaw:number){
    const obj=this.partner.root
    obj.position.set(x,this.floor(x,z)+.013,z)
    obj.rotation.y=yaw
    this.partnerShadow.position.copy(obj.position);this.partnerShadow.position.y+=.045
  }
  protected look(c:T.PerspectiveCamera){
    c.position.copy(this.court.localToWorld(this.eye))
    this.court.localToWorld(this.aim)
    c.lookAt(this.aim)
  }
  dispose(){
    this.guest.visible=this.prior
    disposeTree(this.court)
  }
}
