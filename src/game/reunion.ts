import * as T from 'three'
import { Duet } from './duet.ts'
import { dogArt } from '../art/companions/travelers.ts'
import { collarTag, Lead, striker } from '../art/token.ts'
import { dropShadow } from '../art/mesh.ts'
import { articulation } from '../engine/voice.ts'
import { smooth } from '../engine/math.ts'
import type { Adventure } from './adventure.ts'
import type { Line, Stage } from './director.ts'
import type { Framing } from './framing.ts'

/** The bell dais is a fixed stage. Approaching from the village or the
 * back of the arena changes neither the camera axis nor the active save. */
export class Reunion extends Duet implements Stage {
  private dog=this.partner
  private head=this.dog.root.getObjectByName('head')!
  private tongue=this.dog.root.getObjectByName('tongue')!
  private bell=striker()
  private tag=collarTag()
  private leash=new Lead()
  private shade=dropShadow()
  private jaw=new T.Vector3()
  private wrist=new T.Vector3()
  private held=new T.Vector3()
  private previous?:Line
  private sniff=0
  private dropped=false
  private time=0
  private struck=false
  constructor(game:Adventure,guest:T.Object3D){
    super(game,guest,dogArt(),.91,0,-1.256,.04)
    const {court,frog,dog}=this
    this.shade.scale.setScalar(.34)
    court.add(this.bell,this.shade,this.tag,this.leash.root)
    for(let i=0;i<6;i++){
      frog.animate(.095,{glance:.81})
      dog.animate(.095,{stance:'proud'})
    }
  }
  private mouth(){
    this.jaw.set(0,.131,.779)
    this.head.localToWorld(this.jaw)
    this.court.worldToLocal(this.jaw)
    return this.jaw
  }
  private clapper(holding:boolean,release:boolean,age:number,reduced:boolean){
    const b=this.bell
    if(holding){
      this.held.copy(this.mouth())
      b.position.copy(this.held)
      b.rotation.set(0,.95,-.122,'YXZ')
      this.tongue.scale.y=.06
    }else{
      const t=release&&!reduced?age:1
      const ground=this.floor(-.115,.766)+.138
      const y=Math.max(.005,this.held.y-ground)
      // A short free fall and one dull rebound on the stone.
      const impact=Math.sqrt(2*y/12)
      const after=Math.max(0,t-impact)
      const h=t<impact?y-6*t*t:Math.max(0,after*(1.59-6*after))
      const a=smooth(0,impact+.27,t)
      b.position.set(this.held.x+(-.115-this.held.x)*a,ground+h,this.held.z+(.766-this.held.z)*a)
      // The head is wider than the loop. Rest along the two rims
      // instead of tipping either end beneath the stone.
      b.rotation.set(-.38*Math.sin(a*Math.PI),.95-.716*a,-.122+.061*a,'YXZ')
      if(release&&t>=impact&&!this.struck){
        this.struck=true
        this.game.audio.play('clapper',-.21,.61)
      }
    }
    this.shade.position.copy(b.position)
    this.shade.position.y=this.floor(b.position.x,b.position.z)+.031
    this.shade.visible=b.position.y-this.shade.position.y<.35
  }
  private actors(line:Line,dt:number,age:number,reduced:boolean){
    const {frog,dog}=this
    const start=line.beat==='striker',offer=line.beat==='leash',kneel=line.beat==='kneel'
    const read=line.beat==='collar'||line.beat==='reverse'
    const t=reduced?1.87:age
    if(this.previous!==line){
      this.dropped=this.previous?.beat==='striker'&&!line.choices
      if(read)this.game.audio.play('clasp',.11,.64,line.beat==='reverse'?1.21:.95)
      this.previous=line
    }
    this.time+=dt
    this.tag.visible=read
    this.leash.root.visible=offer
    const approach=kneel?smooth(.08,1.12,t):0
    const fold=kneel?smooth(0,.664,t):0
    const pulse=!reduced&&age>.2&&age<1.27?Math.sin((age-.2)*Math.PI*3/1.07)**4:0
    if(kneel&&this.sniff<3&&age>=.343+this.sniff*.356){
      this.game.audio.play('sniff',-.24,.64,1.07-.057*this.sniff++)
    }
    frog.animate(dt,{stance:start||kneel||offer||line.choices?'walk':line.actor==='frog'?'talk':'ponder',
      crouch:fold,glance:start?.93:kneel?.37:.74,look:-.13,
      mouth:line.actor==='frog'?articulation(age,'frog'):0})
    const x=-.994+approach*.109,z=.044+approach*.058
    this.place(x,z,1.194+approach*.036)
    dog.animate(dt,{stance:start?'walk':'proud',look:.14,mouth:line.actor==='dog'?articulation(age,'dog'):0,
      speed:kneel&&!reduced?.94*Math.sin(approach*Math.PI):0})
    if(kneel||start||offer){
      this.head.rotation.x=start?-.05:offer?.135:.062+.195*pulse+.19*smooth(1.09,1.7,t)
      this.head.rotation.y=.054+approach*.026
      if(kneel){
        this.head.rotation.z+=.147*approach
        this.tongue.scale.y*=.1
      }
    }
    this.clapper(start,this.dropped,age,reduced)
    if(offer){
      this.tongue.scale.y=.14
      frog.limbs[1].hand.getWorldPosition(this.wrist)
      this.court.worldToLocal(this.wrist)
      this.leash.frame(this.mouth(),this.wrist,reduced?0:this.time)
    }
  }
  frame(c:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    this.actors(line,dt,age,reduced)
    const {court,eye,aim,anchor,tag}=this,beat=line.beat
    const front=beat==='collar',insert=front||beat==='reverse'
    const wide=beat==='striker',pair=beat==='kneel'||beat==='leash'
    const small=c.aspect<1.18,hero=line.actor==='frog'
    const drift=reduced?0:Math.exp(-age*.96)
    this.frog.root.visible=this.dog.root.visible=!insert
    this.bell.visible=!insert
    if(insert){
      const sway=reduced?0:Math.sin(3.7*age)*Math.exp(-age*.91)
      tag.position.set(.024*sway,1.49,.78)
      tag.rotation.set(-.094+.052*sway,(front?0:Math.PI)+.143+.162*drift+.092*sway,.056-.057*sway,'YXZ')
      aim.copy(tag.position);aim.y-=.134
      eye.set(.024,1.54,2.06+.17*drift)
      c.fov=small?51:39
    }else if(wide){
      eye.set(.39+.21*drift,2.12+.075*drift,(small?7.37:5.18)+.44*drift)
      aim.set(-.07,1.008,0);c.fov=small?58:41
    }else if(pair){
      eye.set(.064+.172*drift,1.729,(small?5.43:3.21)+.316*drift)
      aim.set(.012,1.209,.136);c.fov=small?52:38
    }else{
      const role=hero?this.frog:this.dog
      anchor.copy(role.root.position)
      anchor.y+=hero?1.61:1.5
      if(hero){
        eye.set(-.354,1.981,(small?4.28:3.026)+drift*.278)
        aim.set(.566,1.462,.1)
      }else{
        eye.set(1.205,1.864,(small?3.768:2.207)+drift*.242)
        aim.set(-.595,1.355,.168)
      }
      c.fov=small?51:38
    }
    this.look(c)
    if(insert)framing.fit(c,court.localToWorld(anchor.copy(tag.position)),0,[.346,.02,-.334,.02])
    else if(wide||pair){
      anchor.set(0,1.376,.217)
      const sniff=beat==='kneel'?(reduced?1:smooth(0,.664,age)):0
      framing.fit(c,court.localToWorld(anchor),0,[.997-.141*sniff,0,beat==='kneel'?-.551:-1.003,0])
    }else if(hero)framing.face(c,'frog',court.localToWorld(anchor),this.frog.root.rotation.y)
    else framing.fit(c,court.localToWorld(anchor),this.dog.root.rotation.y,[.95,.1,-.265,.748])
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(aim)-(insert?0:wide||pair?.12:.336),aperture:insert?1.13:wide?.34:pair?.68:.98}
  }
}
