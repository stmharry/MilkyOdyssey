import * as T from 'three'
import { mistLetter } from '../art/picnic.ts'
import { heroShadow } from '../art/sole.ts'
import { disposeTree, MeshBuilder } from '../art/mesh.ts'
import { articulation } from '../engine/voice.ts'
import type { Framing } from './framing.ts'
import { createActor, taller } from './souls.ts'
import type { Land } from '../world/valley.ts'
import type { Stage, Line } from './director.ts'

/** The close-ups share a stage in the actual shrine courtyard. Character
 * blocking is independent of the direction the player came to breakfast. */
export class Homecoming implements Stage {
  private cast=new T.Group()
  private letter=mistLetter()
  private opened=false
  private target=new T.Vector3()
  private eye=new T.Vector3()
  private seats=[
    {role:'frog',x:-1.44,z:-1.34,yaw:.61},
    {role:'egg',x:.035,z:-1.09,yaw:-.235},
    {role:'dog',x:1.42,z:-1.5,yaw:-.63},
  ] as const
  private family=this.seats.map(s=>createActor(s.role))
  private shadows=this.family.map(actor=>heroShadow(()=>actor))
  constructor(private table:T.Object3D,land:Land){
    table.add(this.cast)
    this.cast.add(this.letter.root)
    table.updateWorldMatrix(true,false)
    const seats=new MeshBuilder()
    for(const [i,{x,z,yaw,role}] of this.seats.entries()){
      const actor=this.family[i]
      const world=table.localToWorld(new T.Vector3(x,0,z))
      const floor=land.floor(world.x,world.z)-world.y
      const y=role==='frog'?floor:Math.max(floor+.15,role==='egg'?.901:.736)
      if(role!=='frog'){
        const r=role==='egg'?.456:.606
        seats.pillar([x,floor+(y-floor)/2-.055,z],r*.81,r*.89,y-floor+.06,0x923b25,20)
        seats.pillar([x,y-.095,z],r,r,.115,0xbc552f,20)
        seats.pillar([x,y-.04,z],r,r*.974,.063,0xe9b552,20)
      }
      actor.root.position.set(x,y+(role==='frog'?.011:-.008),z)
      actor.root.rotation.y=yaw
      const shadow=this.shadows[i]
      shadow.position.set(x,y+.012,z)
      shadow.scale.setScalar(actor.root.scale.x)
      this.cast.add(actor.root,shadow)
      for(let j=0;j<6;j++)actor.animate(.082,{stance:role==='frog'?'ponder':'walk'})
    }
    this.cast.add(seats.mesh(new T.MeshStandardMaterial({vertexColors:true})))
  }
  frame(camera:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    const {cast,eye,target,family}=this
    const near=line.shot==='prop'
    const speaker=this.seats.findIndex(s=>line.actor===s.role)
    const wide=speaker<0&&!near
    for(const [i,{role}]of this.seats.entries()){
      family[i].root.visible=this.shadows[i].visible=speaker<0||speaker===i
      // No speech motion for the egg, even after the letter opens.
      if(role==='egg')continue
      family[i].animate(dt,{stance:role==='frog'?'ponder':'talk',glance:role==='frog'?.93:0,
        mouth:line.actor===role?articulation(age,role):0})
    }
    if(near)this.opened=true
    this.letter.show(near?reduced?1.03:age:this.opened?1.64:0,reduced)
    const drift=reduced?0:.284*Math.exp(-age*.68)
    const portrait=camera.aspect<1.24
    if(wide){
      eye.set(-.52+drift,2.47+drift*.25,(portrait?8.62:4.56)+drift)
      target.set(.001,1.239,-.615)
    }else if(near){
      eye.set(-.386,2.143+drift,.955)
      target.set(0,1.146,.065)
    }else{
      target.copy(family[speaker].root.position)
      target.y+=taller(this.seats[speaker].role)-.061
      const ax=[1.79,-.428,-1.26][speaker]
      eye.copy(target).add(this.eyeOffset.set(ax,speaker===0?.663:.237,[3.32,1.7,1.901][speaker]+drift))
      target.x+=speaker===0?.24:-.06
    }
    camera.position.copy(cast.localToWorld(eye))
    cast.localToWorld(target)
    camera.lookAt(target)
    camera.fov=portrait?wide?53:50:wide?40:near?37:39
    if(wide){
      framing.fit(camera,cast.localToWorld(this.eyeOffset.set(0,0,-1.34)),this.table.rotation.y,[2.535,0,.91,1.42])
    }else if(near){
      // Protect the raised feather and the nearest corner of the envelope.
      const yaw=this.table.rotation.y+Math.atan2(-.386,.955)
      framing.fit(camera,cast.localToWorld(this.eyeOffset.set(0,0,0)),yaw,[1.502,-.123,.965,.245])
    }else{
      const {role,yaw}=this.seats[speaker]
      const anchor=this.eyeOffset.copy(family[speaker].root.position)
      anchor.y+=taller(role)
      framing.face(camera,role,cast.localToWorld(anchor),yaw+this.table.rotation.y)
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {distance:eye.distanceTo(target),aperture:wide?.19:.86}
  }
  private eyeOffset=new T.Vector3()
  dispose(){disposeTree(this.cast)}
}
