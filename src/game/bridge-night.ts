import * as T from 'three'
import { heroShadow } from '../art/sole.ts'
import { disposeTree, MeshBuilder } from '../art/mesh.ts'
import { lotus } from '../art/river-light.ts'
import { wishPaper,holdRim } from '../art/river-wish.ts'
import { glow } from './dew.ts'
import { articulation } from '../engine/voice.ts'
import { mix, smooth } from '../engine/math.ts'
import { bridgeHeight,river } from '../world/valley.ts'
import { createActor,taller } from './souls.ts'
import type { Adventure } from './adventure.ts'
import type { Stage,Line } from './director.ts'

/** The brothers stand on the same bridge that the player crossed on the
 * first morning. Leave the player and their collision body by the rail. Only the paper light leaves the bridge. */
export class BridgeNight implements Stage{
  readonly music='night'
  private cast=new T.Group()
  private eye=new T.Vector3()
  private at=new T.Vector3()
  private lamp=new T.Group()
  private note=wishPaper()
  private words=''
  private flame=glow(0xff9b2b,1.61)
  private family=([
    ['dog',.35,.46],['frog',1.048,2.067],['sigma',1.01,3.924],['egg',.572,5.723],
  ] as const).map(([role,x,z])=>{
    const actor=createActor(role),y=bridgeHeight(z)+.016
    const shadow=heroShadow(()=>actor)
    shadow.position.set(x,y+.024,z)
    actor.root.position.set(x,y,z)
    actor.root.rotation.y=Math.PI*.5
    this.cast.add(actor.root,shadow)
    for(let j=0;j<5;j++)actor.animate(.07,{stance:'walk'})
    const reach=role==='frog'?holdRim(actor.root,-1):role==='sigma'?holdRim(actor.root,1):undefined
    return {actor,role,x,y,z,reach}
  })
  released=0
  time=0
  constructor(g:Adventure,private inscription:()=>string){
    g.world.root.add(this.cast)
    const paper=new MeshBuilder()
    paper.lathe([[-.067,.182],[-.05,.286],[.003,.339],[.019,.33],[.02,.003]],
      (_,y)=>y<0?0x6a3627:0xc66927,16,1)
    lotus(paper,0xffb83a,.021)
    paper.rock([0,.345,0],[.043,.114,.051],0xffffe4,[0,0,.11])
    this.flame.position.y=.345
    this.lamp.add(paper.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),this.flame,this.note.mesh)
    this.cast.add(this.lamp)
  }
  frame(camera:T.PerspectiveCamera,l:Line,dt:number,age:number,reduced:boolean){
    const {family,eye,at,lamp}=this
    this.time+=dt
    const send=l.shot==='release'
    if(send)this.released=reduced?1:smooth(.175,1.84,age)
    if(l.shot==='far')this.released=1
    if(!send&&this.released>0)this.released=1
    const u=this.released
    this.words=this.inscription()
    this.note.update(this.words,smooth(.04,.65,u))
    const x=mix(1.878,4.134,u)+.123*u*Math.sin(this.time)
    lamp.position.set(x,mix(2.893,.085,u*u)+Math.sin(this.time*2.39)*.014,
      mix(2.992,river(x)-.244,u))
    lamp.rotation.set(.062*Math.sin(this.time*2.4),u*2.05,.066*Math.cos(this.time*2.48))
    this.flame.material.uniforms.scale.value=1.67+.083*Math.sin(this.time*9.72)
    for(const {role,actor,z,reach} of family){
      const speaking=l.actor===role
      const brother=role==='frog'||role==='sigma'
      const sign=z>3?-1:1
      const exchange=brother&&u===1&&!!l.actor
      const face=brother?(exchange?.731:l.shot==='far'?.18:.441):.491
      actor.root.rotation.y=Math.PI*.5-face*sign
      actor.animate(dt,{stance:speaking?'talk':role==='frog'&&u===0&&!this.words?'ponder':'walk',
        look:-sign*(exchange?.276:brother?.127:.083),glance:exchange?-.31:.27,
        mouth:speaking?articulation(age,role):0})
      if(this.words||l.shot==='prop')reach?.(lamp.position,1-smooth(.03,.34,u))
    }
    const speaker=family.find(f=>f.role===l.actor)
    const drift=reduced?0:.31*Math.exp(-age*.69)
    const portrait=camera.aspect<1.24
    if(l.shot==='far'){
      // Face the moon from above the upstream reach. Let the river bend
      // lead back to the two people by the rail.
      eye.set(-7.5-drift,2.78+drift*.35,8.5+drift*.11)
      at.set(.4,4.98,2.43)
      camera.fov=portrait?66:54
    }else if(send){
      eye.set(5.5+u*.74,3.16-u*2.31,4.86+u*1.71)
      at.copy(lamp.position)
      at.y+=.143
      camera.fov=portrait?54:38
    }else if(l.shot==='prop'){
      eye.set(3.492+drift,3.515,3.066)
      at.copy(lamp.position);at.y+=.034;at.x+=.194
      camera.fov=portrait?54:38
    }else if(speaker){
      const {role,x,y,z}=speaker
      const pair=role==='frog'||role==='sigma'
      at.set(x,y+taller(role)-.209,pair?mix(z,3,.465):z)
      eye.set(x+(portrait?3.9:pair?3.37:2.57)+drift,at.y+.457,at.z+(pair?.38:-.45)*(z<3?1:-1))
      camera.fov=portrait?53:pair?38:41
    }else{
      eye.set(Math.max(6.02,9.9/camera.aspect)+drift,4.237+drift,4.18+drift)
      at.set(.629,2.6,3)
      camera.fov=portrait?55:43
    }
    camera.position.copy(eye)
    camera.lookAt(at)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {distance:eye.distanceTo(at),aperture:send||l.shot==='prop'?.416:speaker?.282:0}
  }
  dispose(){this.note.dispose();disposeTree(this.cast)}
}
