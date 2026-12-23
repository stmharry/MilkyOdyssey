import * as T from 'three'
import { Hero } from '../art/hero.ts'
import { disposeTree,type Point } from '../art/mesh.ts'
import { heroShadow } from '../art/sole.ts'
import { support } from '../art/river-wish.ts'
import type { Cue } from '../engine/audio.ts'
import { heading,smooth } from '../engine/math.ts'
import { articulation } from '../engine/voice.ts'
import type { Line,Stage } from './director.ts'
import type { Expedition } from './expedition.ts'
import type { Framing } from './framing.ts'
import type { Save } from './save.ts'

/** Local stage coordinates. The frog looks along +Z. A close shot
 * looks over his shoulder, a reverse sees his face above the object. */
export interface Cut {
  eye:Point
  at:Point
  angle:number
  // Upper and lower extents of the important detail in this shot.
  marks?:[number,number,number,number]
  blur?:number
  overhead?:boolean
  hear?:number
}
export interface Moment {
  shot:number
  t:number
  still:boolean
  voice:boolean
  beat:(time:number,cue:Cue,pitch?:number,strength?:number)=>void
}
export interface Keepsake {
  item:T.Group
  grip:Point
  yaw:number
  move:(moment:Moment)=>Cut|undefined
  dispose?:()=>void
}
export type Find={title:string;make:(s:Save)=>Keepsake}

/** A sealed memory is independent of which companion won or approached
 * the seal. Never teleport the leader or replace their saved equipment. */
export class Recollection implements Stage {
  private court=new T.Group()
  private hero=new Hero()
  private hands=[-1,1].map(s=>({s,place:support(this.hero.root,s)}))
  private wrist=new T.Vector3()
  private eye=new T.Vector3()
  private look=new T.Vector3()
  private readonly shots=new WeakMap<Line,number>()
  private last=-1
  private lastTime=-1
  private played=0
  private treasure:Keepsake
  private mask:T.Object3D
  private visible:boolean

  constructor(private r:Expedition,find:Find){
    const g=r.g,land=g.world.land
    // The director queues these lines by reference. A language switch
    // can replace the chapter's live array midway through the same cut.
    r.ch.outro.forEach((line,i)=>this.shots.set(line,i))
    this.treasure=find.make(r.state)
    this.mask=r.get('sealAfter').root
    this.visible=this.mask.visible
    this.mask.visible=false
    const {x,z}=this.mask.position
    this.court.position.set(x,land.floor(x,z)+.016,z)
    this.court.rotation.y=this.treasure.yaw
    r.root.add(this.court)
    const shadow=heroShadow(()=>this.hero)
    shadow.position.y=.021
    this.court.add(this.hero.root,shadow,this.treasure.item)
    for(let i=0;i<6;i++)this.hero.animate(.08,{glance:.93})
  }
  frame(c:T.PerspectiveCamera,l:Line,dt:number,age:number,still:boolean,framing:Framing){
    const {r,hero,treasure,eye,look}=this
    const shot=this.shots.get(l)??r.ch.outro.indexOf(l)
    const voice=l.actor==='frog'
    if(this.last!==shot){
      this.last=shot
      this.lastTime=-1
      r.g.display.renderer.shadowMap.needsUpdate=true
    }
    const beat=(time:number,cue:Cue,pitch=1,strength=.68)=>{
      if(time>this.lastTime&&time<=age)r.g.audio.play(cue,0,strength,pitch)
    }
    this.played+=dt
    const t=still?8:age
    const lift=still?0:.011*Math.sin(this.played*2.35)
    const m={shot,t,still,voice,beat}
    const insert=treasure.move(m)
    this.lastTime=age
    const turn=insert?.hear?smooth(.224,.885,t):0
    const glance=voice?.995-.43*smooth(.617,1.084,t):1-.938*turn
    const lookTo=voice?-.077:.018+turn*(insert?.hear??0)
    hero.animate(dt,{stance:'talk',glance,look:lookTo,mouth:voice?articulation(age,'frog'):0})
    hero.head.rotation.x+=.147*glance
    const item=treasure.item
    item.position.set(0,1.318+lift,.935)
    const [w,y,z]=treasure.grip
    for(const {s,place} of this.hands){
      const p=this.wrist.set(s*w,y,z).add(item.position)
      place(this.court.localToWorld(p),1)
    }
    const shotSize=c.aspect<1.24
    const drift=still?0:Math.exp(-age*.978)
    const reverse=shot>2
    if(insert){
      eye.fromArray(insert.eye)
      look.fromArray(insert.at)
      look.y+=lift
      c.fov=insert.angle
      if(shotSize)c.fov+=16
    }else if(voice){
      const side=reverse?-.514:1.12
      eye.set(side+drift*.076,reverse?1.878:2.129,(reverse?3.163:3.93)+drift*.134)
      look.set(reverse?-.093:.141,1.814,.267)
      c.fov=shotSize?45:reverse?32:35
    }else{
      eye.set(-1.797-drift*.323,2.35,(shotSize?6.42:4.96)+drift*.392)
      look.set(.51,1.16,.428)
      c.fov=47
    }
    c.position.copy(this.court.localToWorld(eye))
    this.court.localToWorld(look)
    const yaw=this.court.rotation.y
    // A page held nearly flat has its own up direction. A small horizontal
    // dolly through the zenith would otherwise roll the view by half a turn.
    if(insert?.overhead)c.up.set(Math.sin(yaw-.031),0,Math.cos(yaw-.031))
    c.lookAt(look)
    c.up.set(0,1,0)
    if(insert?.marks)framing.fit(c,look,insert.overhead?yaw+Math.PI:heading(look,c.position),insert.marks)
    else if(voice)framing.face(c,'frog',look,this.court.rotation.y)
    else framing.fit(c,look,heading(look,c.position),[1.24,-.262,-.21,.406])
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    return {distance:eye.distanceTo(look),aperture:insert?.blur??(voice?.72:.307)}
  }
  dispose(){
    this.mask.visible=this.visible
    this.treasure.dispose?.()
    disposeTree(this.court)
  }
}
