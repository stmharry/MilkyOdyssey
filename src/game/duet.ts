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
  protected partnerShadow=heroShadow(()=>this.partner)
  private normal=new T.Vector3()
  private tangent=new T.Quaternion()
  private up=new T.Vector3(0,1,0)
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
    this.ground(frog.root,shadow)
    court.add(frog.root,partner.root,shadow,this.partnerShadow)
  }
  protected floor(x:number,z:number){
    const p=this.court.position
    return this.game.world.land.floor(x+p.x,z+p.z)-p.y+this.paving
  }
  // All stage coordinates are relative to the guest. Match the tangent
  // of the trail under each actor, including the cross slope at the stump.
  private ground(obj:T.Object3D,shadow:T.Object3D){
    const {x,z}=obj.position
    const hx=(this.floor(x+.23,z)-this.floor(x-.23,z))/.46
    const hz=(this.floor(x,z+.23)-this.floor(x,z-.23))/.46
    this.tangent.setFromUnitVectors(this.up,this.normal.set(-hx,1,-hz).normalize())
    shadow.position.copy(obj.position)
    shadow.position.y+=.025*obj.scale.x
    shadow.scale.copy(obj.scale)
    shadow.quaternion.copy(this.tangent)
    shadow.rotateX(-Math.PI/2)
  }
  protected plant(){
    // Hero.incline expects a world-space root. Sample each sole in court
    // space instead, leaving the upper body upright for the reaction shot.
    for(const {calf,foot} of this.frog.limbs){
      const p=this.court.worldToLocal(foot.localToWorld(this.anchor.set(0,-.139,.076)))
      const dy=this.floor(p.x,p.z)+.019-p.y
      calf.position.y+=dy*.475
      foot.position.y+=dy*.525
      const yaw=this.frog.root.rotation.y+foot.rotation.y
      const {x,y,z}=this.normal.set(0,0,1).applyQuaternion(this.frogShadow.quaternion)
      foot.rotation.x+=Math.atan2(x*Math.sin(yaw)+z*Math.cos(yaw),y)
      foot.rotation.z=Math.atan2(z*Math.sin(yaw)-x*Math.cos(yaw),y)
    }
  }
  protected place(x:number,z:number,yaw:number){
    const obj=this.partner.root
    obj.position.set(x,this.floor(x,z)+.013,z)
    this.ground(obj,this.partnerShadow)
    obj.quaternion.copy(this.tangent)
    obj.rotateY(yaw)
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
