import * as T from 'three'
import { mistLetter } from '../art/picnic.ts'
import { heroShadow } from '../art/sole.ts'
import { disposeTree, MeshBuilder } from '../art/mesh.ts'
import { articulation } from '../engine/voice.ts'
import { createActor } from './souls.ts'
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
  constructor(table:T.Object3D,land:Land){
    table.add(this.cast)
    this.cast.add(this.letter.root)
    table.updateWorldMatrix(true,false)
    const seats=new MeshBuilder()
    for(const [i,{x,z,yaw,role}] of this.seats.entries()){
      const actor=this.family[i]
      const world=table.localToWorld(new T.Vector3(x,0,z))
      const floor=land.floor(world.x,world.z)-world.y
      const y=role==='frog'?floor:Math.max(floor+.15,role==='egg'?.491:.445)
      if(role!=='frog'){
        const r=role==='egg'?.65:.73
        seats.pillar([x,floor+(y-floor)/2-.055,z],r*.81,r*.89,y-floor+.06,0x923b25,20)
        seats.pillar([x,y-.095,z],r,r,.115,0xbc552f,20)
        seats.pillar([x,y-.04,z],r,r*.974,.063,0xe9b552,20)
      }
      actor.root.position.set(x,y+.016,z)
      actor.root.rotation.y=yaw
      actor.root.scale.setScalar(role==='dog'?.81:1)
      const shadow=heroShadow(()=>actor)
      shadow.position.set(x,y+.046,z)
      shadow.scale.setScalar(actor.root.scale.x)
      this.cast.add(actor.root,shadow)
      for(let j=0;j<6;j++)actor.animate(.082,{stance:role==='frog'?'ponder':'walk'})
    }
    this.cast.add(seats.mesh(new T.MeshStandardMaterial({vertexColors:true})))
  }
  frame(camera:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean){
    const {cast,eye,target,family}=this
    for(const [i,{role}]of this.seats.entries()){
      family[i].animate(dt,{stance:role==='frog'?'ponder':'talk',glance:role==='frog'?.71:0,
        mouth:line.actor===role?articulation(age,role):0})
    }
    const near=line.shot==='prop'
    if(near)this.opened=true
    this.letter.show(near?reduced?1.03:age:this.opened?1.64:0,reduced)
    const speaker=this.seats.findIndex(s=>line.actor===s.role)
    const wide=speaker<0&&!near
    const drift=reduced?0:.284*Math.exp(-age*.68)
    const portrait=camera.aspect<1.24
    if(wide){
      eye.set(-.52+drift,2.42+drift*.25,(portrait?8.62:5.35)+drift)
      target.set(.001,1.239,-.615)
    }else if(near){
      eye.set(-.386,2.143+drift,.955)
      target.set(0,1.146,.065)
    }else{
      target.copy(family[speaker].root.position)
      target.y+=[1.695,1.108,1.105][speaker]
      const ax=[1.79,-.78,-1.42][speaker]
      eye.copy(target).add(this.eyeOffset.set(ax,.663,(speaker===0?3.32:2.44)+drift))
      target.x+=speaker===0?.24:-.06
    }
    camera.position.copy(cast.localToWorld(eye))
    cast.localToWorld(target)
    camera.lookAt(target)
    camera.fov=portrait?wide?53:50:wide?40:near?37:39
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {distance:eye.distanceTo(target),aperture:wide?.19:.86}
  }
  private eyeOffset=new T.Vector3()
  dispose(){disposeTree(this.cast)}
}
