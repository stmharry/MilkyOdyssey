import * as T from 'three'
import { Hero } from '../art/hero.ts'
import { disposeTree, type Point } from '../art/mesh.ts'
import { heroShadow } from '../art/sole.ts'
import type { Actor } from '../art/contracts.ts'
import type { Cue } from '../engine/audio.ts'
import { heading } from '../engine/math.ts'
import type { Expedition } from './expedition.ts'
import type { Line, Stage } from './director.ts'
import type { Framing } from './framing.ts'
import { createActor } from './souls.ts'

type Resident='rooster'|'trickster'|'little'
export interface Lens {
  from:Point;to:Point
  fov:number
  // Two pairs of height and depth, relative to the attention point.
  hold?:[number,number,number,number]
  blur?:number
  // Match the old lens and portrait for a solo insert. Establishing
  // shots, handovers and group poses stay in world metres.
  solo?:boolean
}

/** The speaking cast in a forest clearing has its own feet and shadow
 * contacts. Their marks stay put if the player approaches from behind
 * or brings the same character to the conversation in a later journey. */
export abstract class Clearing implements Stage {
  protected floor=new T.Group()
  protected resident:Actor
  protected frog=new Hero()
  private residentShadow=heroShadow(()=>this.resident)
  private frogShadow=heroShadow(()=>this.frog)
  private original:T.Object3D
  private visible:boolean
  private last?:Line
  private lastAge=-1
  private age=0
  private eye=new T.Vector3()
  private center=new T.Vector3()

  constructor(protected r:Expedition,readonly role:Resident,turn:number,x:number,z:number,dx=0,dz=0){
    const base=r.get(role).root
    this.original=base
    this.visible=base.visible
    base.visible=false
    this.resident=createActor(role)
    const floor=this.floor
    floor.rotation.y=turn
    const u=base.position.x+dx,v=base.position.z+dz
    floor.position.set(u,r.g.world.land.floor(u,v),v)
    floor.name='林間 · '+role
    r.root.add(floor)
    const host=this.resident.root
    const shadow=this.residentShadow
    shadow.scale.copy(host.scale)
    const visitor=this.frog.root
    const p=floor.localToWorld(new T.Vector3(x,0,z))
    visitor.position.set(x,r.g.world.land.floor(p.x,p.z)-floor.position.y+.006,z)
    visitor.rotation.y=Math.atan2(-x,-z)
    floor.add(host,shadow,visitor,this.frogShadow)
    this.frog.animate(.14,{stance:'talk',mouth:0})
  }

  protected sound(t:number,cue:Cue,pitch=1,strength=.7,pan=0){
    if(t>this.lastAge&&t<=this.age)this.r.g.audio.play(cue,pan,strength,pitch)
  }
  // Override on a flat practice ground so an aerial pose separates
  // from its contact. The other scenes stand on sloped terrain.
  protected grounded=false
  protected abstract pose(l:Line,dt:number,t:number,still:boolean):Lens
  frame(camera:T.PerspectiveCamera,l:Line,dt:number,age:number,still:boolean,framing:Framing){
    if(this.last!==l){
      this.last=l
      this.lastAge=-1
      this.r.g.display.renderer.shadowMap.needsUpdate=true
    }
    this.age=age
    const lens=this.pose(l,dt,still?8:age,still)
    const host=this.resident.root,cast=this.residentShadow
    cast.visible=host.visible
    cast.position.copy(host.position);cast.position.y=this.grounded?.028:host.position.y+.028
    const shadow=this.frogShadow,frog=this.frog.root
    shadow.visible=frog.visible
    shadow.position.copy(frog.position);shadow.position.y=this.grounded?.026:frog.position.y+.026
    this.lastAge=age
    const {eye,center,floor}=this
    const factor=lens.solo?host.scale.x:1
    eye.fromArray(lens.from)
    center.fromArray(lens.to)
    if(lens.solo){
      eye.multiplyScalar(factor).add(host.position)
      center.multiplyScalar(factor).add(host.position)
    }
    floor.localToWorld(eye)
    floor.localToWorld(center)
    camera.position.copy(eye)
    camera.fov=lens.fov+(camera.aspect<1.21?17:0)
    camera.lookAt(center)
    if(lens.hold)framing.fit(camera,center,heading(center,eye),lens.hold,factor)
    else if(l.actor)framing.face(camera,l.actor,center,floor.rotation.y+(l.actor==='frog'?this.frog.root.rotation.y:0))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return {distance:eye.distanceTo(center),aperture:lens.blur??.62}
  }
  dispose(){
    this.original.visible=this.visible
    disposeTree(this.floor)
  }
}
