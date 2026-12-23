import * as T from 'three'
import { Duet } from './duet.ts'
import { dogArt } from '../art/companions/hound.ts'
import { brassTag, Lead, striker } from '../art/token.ts'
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
  private bite=this.dog.root.getObjectByName('bite')!
  private body=this.dog.root.getObjectByName('body')!
  private bell=striker()
  private tag=brassTag()
  private leash=new Lead()
  private shade=dropShadow()
  private jaw=new T.Vector3()
  private wrist=new T.Vector3()
  private held=new T.Vector3()
  private previous?:Line
  private laughs=0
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
    this.bite.getWorldPosition(this.jaw)
    this.court.worldToLocal(this.jaw)
    return this.jaw
  }
  private clapper(holding:boolean,release:boolean,age:number,reduced:boolean){
    const b=this.bell,token=b.children[0]
    if(holding){
      this.held.copy(this.mouth())
      b.position.copy(this.held)
      b.rotation.set(0,this.dog.root.rotation.y+this.head.rotation.y,-.077,'YXZ')
      token.rotation.set(-.11+.038*Math.sin(this.time*6.1),-.39,.083)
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
      b.rotation.set(-.38*Math.sin(a*Math.PI),.676-.442*a,-.077+.016*a,'YXZ')
      // The tag finishes tipping just before the ring touches down.
      const fold=smooth(0,impact-.027,t)
      token.rotation.set(-.11-1.344*fold,-.39*(1-fold),.083*(1-fold),'YXZ')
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
    const read=line.beat==='plate'||line.beat==='reverse'
    const t=reduced?1.94:age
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
    if(kneel&&this.laughs<3&&age>=.297+this.laughs*.356){
      this.game.audio.play('chuckle',-.24,.69,[1.065,1.127,.94][this.laughs++])
    }
    frog.animate(dt,{stance:start||kneel||offer||line.choices?'walk':line.actor==='frog'?'talk':'ponder',
      crouch:fold,glance:start?.93:kneel?.37:.74,look:-.13,
      mouth:line.actor==='frog'?articulation(age,'frog'):0})
    const x=-1.014+approach*.189,z=.044+approach*.031
    const angle=start?.676:offer?1.13:kneel?.716+.543*approach:.677
    this.place(x,z,angle)
    dog.animate(dt,{stance:'walk',mouth:0,speed:kneel&&!reduced?.86*Math.sin(approach*Math.PI):0})
    // Keep the grin in the shot. No independent tongue, muzzle, speech
    // or blinking. The whole chest heaves on each of the three vowels.
    const chuckle=kneel?pulse:0,settle=kneel?smooth(1.17,1.71,t):0
    const bark=line.actor==='dog'&&!line.choices&&!reduced?smooth(.025,.16,t)-smooth(.184,.492,t):0
    this.body.position.y=.774+.008*Math.sin(this.time*2.2)*(1-settle)+.062*chuckle+.027*bark
    this.body.rotation.set(.034*chuckle+.018*settle-.07*bark,0,-.029*chuckle,'YXZ')
    this.head.rotation.set((start?-.027:offer?.094:.006)+.129*chuckle+.128*settle-.101*bark,
      kneel?.08*approach:start?0:offer?.11:.04,.042*chuckle+.05*settle,'YXZ')
    this.clapper(start,this.dropped,age,reduced)
    if(offer){
      frog.limbs[1].hand.getWorldPosition(this.wrist)
      this.court.worldToLocal(this.wrist)
      this.leash.frame(this.mouth(),this.wrist,reduced?0:this.time)
    }
  }
  frame(c:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    this.actors(line,dt,age,reduced)
    const {court,eye,aim,anchor,tag}=this,beat=line.beat
    const front=beat==='plate',insert=front||beat==='reverse'
    const wide=beat==='striker',pair=beat==='kneel'||beat==='leash'
    const small=c.aspect<1.18,hero=line.actor==='frog'
    const drift=reduced?0:Math.exp(-age*.96)
    this.frog.root.visible=this.frogShadow.visible=hero||wide||pair
    this.dog.root.visible=!insert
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
      eye.set(.705+.124*drift,1.772,(small?5.66:3.642)+.273*drift)
      aim.set(-.068,1.223,.171);c.fov=small?52:40
    }else{
      const role=hero?this.frog:this.dog
      anchor.copy(role.root.position)
      anchor.y+=hero?1.61:1.5
      if(hero){
        eye.set(-.354,1.981,(small?4.28:3.026)+drift*.278)
        aim.set(.566,1.462,.1)
      }else{
        eye.set(1.074,1.967,(small?3.961:2.671)+drift*.217)
        aim.set(-.471,1.412,.634)
      }
      c.fov=small?51:38
    }
    this.look(c)
    if(insert)framing.fit(c,court.localToWorld(anchor.copy(tag.position)),0,[.346,.02,-.334,.02])
    else if(wide||pair){
      anchor.set(0,1.376,.217)
      const kneel=beat==='kneel'?(reduced?1:smooth(0,.664,age)):0
      framing.fit(c,court.localToWorld(anchor),0,[.997-.1*kneel,.608,beat==='kneel'?-.551:-1.003,.39])
    }else if(hero)framing.face(c,'frog',court.localToWorld(anchor),this.frog.root.rotation.y)
    else framing.fit(c,court.localToWorld(anchor),this.dog.root.rotation.y,[.727,.591,-.329,.957])
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(aim)-(insert?0:wide||pair?.12:.336),aperture:insert?1.13:wide?.34:pair?.68:.98}
  }
}
