import * as T from 'three'
import { dogArt } from '../art/companions/hound.ts'
import { bouquet,branch } from '../art/branch.ts'
import { smooth } from '../engine/math.ts'
import { articulation } from '../engine/voice.ts'
import { Duet } from './duet.ts'
import type { Adventure } from './adventure.ts'
import type { Line,Stage } from './director.ts'
import type { Framing } from './framing.ts'

/** Reverse the bell rescue. At the bell the frog offers a hand. Up on
 * the slope the dog puts something into it, then waits for a reply. */
export class GrassLetter extends Duet implements Stage {
  private twig:ReturnType<typeof branch>
  private dog=this.partner
  private jaw=this.dog.root.getObjectByName('bite')!
  private head=this.dog.root.getObjectByName('head')!
  private chest=this.dog.root.getObjectByName('body')!
  private grip=new T.Vector3()
  private flowers?:ReturnType<typeof bouquet>
  private time=0
  private last?:Line
  private laughed=false
  constructor(g:Adventure,site:T.Object3D,private ending:boolean,private gift=false){
    super(g,site,dogArt(),.885,-.093,-.939)
    this.twig=branch(ending)
    this.court.add(this.twig)
    if(gift){
      const flowers=this.flowers=bouquet()
      flowers.position.set(-.438,.061,.034)
      this.twig.add(flowers)
    }
    this.frog.animate(1,{stance:ending?'walk':'ponder'})
    this.dog.animate(.6,{})
  }
  frame(c:T.PerspectiveCamera,l:Line,dt:number,age:number,reduced:boolean,framing:Framing){
    const {dog,frog,twig,eye,aim,anchor,ending}=this
    const close=l.shot==='prop',two=l.shot==='far',hero=l.actor==='frog'
    const nod=ending&&two
    const t=reduced?2:age
    const drift=reduced?0:Math.exp(-age*.956)
    this.time+=dt
    if(this.last!==l){
      this.laughed=false;this.last=l
      if(close)this.game.audio.play('twig',.05,.66,1.19)
    }
    const offer=nod?smooth(.24,1.046,t):0
    const laugh=ending&&l.actor==='dog'&&!l.choices
    const pulse=age>.41&&age<1.17&&!reduced&&laugh?Math.sin((age-.41)*8.27)**4:0
    if(laugh&&!this.laughed&&age>.51){
      this.game.audio.play('chuckle',-.145,.775,.91);this.laughed=true
    }
    frog.root.visible=this.frogShadow.visible=hero||two
    dog.root.visible=!close&&!hero
    frog.root.rotation.y=nod?-1.18:-.79
    frog.animate(dt,{stance:two&&!nod?'ponder':'walk',crouch:nod?.93:0,
      mouth:hero?articulation(age,'frog'):0,glance:.616,look:-.19})
    const turn=two?.734+.33*offer:.62
    this.place((nod?-1.384:-1.172)+offer*.101,.038,turn)
    const p=dog.root.position
    const slope=(this.floor(p.x+.22,p.z)-this.floor(p.x-.22,p.z))/.44
    dog.root.rotation.set(-slope*Math.sin(turn),turn,slope*Math.cos(turn),'YXZ')
    const q=frog.root.position
    frog.incline((this.floor(q.x+.14,q.z)-this.floor(q.x-.14,q.z))/.28,
      (this.floor(q.x,q.z+.14)-this.floor(q.x,q.z-.14))/.28)
    dog.animate(dt,{speed:reduced?0:Math.sin(offer*Math.PI)*.79})
    this.chest.position.y=.774+.006*Math.sin(this.time*2.3)+.067*pulse
    this.chest.rotation.set(.053*pulse+.035*offer,0,-.029*pulse,'YXZ')
    this.head.rotation.set(.107*pulse+.112*offer,.023,.05*offer+.04*pulse,'YXZ')
    twig.visible=close||two
    this.flowers?.scale.setScalar(two?.696:1)
    if(close){
      twig.position.set(0,1.642,.571)
      if(this.gift){
        twig.rotation.set(.134,1.07,.037,'YXZ')
        twig.position.x+=.19
      }else twig.rotation.set(.592-.11*drift,.26-.26*drift,.273,'YXZ')
    }else if(two){
      const p=twig.position
      this.jaw.getWorldPosition(p);this.court.worldToLocal(p)
      if(nod){
        frog.limbs[1].hand.getWorldPosition(this.grip)
        this.court.worldToLocal(this.grip)
        this.grip.y+=.114;this.grip.z+=.175
        p.lerp(this.grip,smooth(.93,1.36,t))
      }
      // The fork points away from the wrist and the ribbon clears the
      // chest when the frog takes the weight of the branch.
      twig.rotation.set(.08*offer,turn+.11*offer,-.06+.193*offer,'YXZ')
    }
    const small=c.aspect<1.18
    if(close){
      aim.copy(twig.position);aim.y+=this.gift?.139:-.069
      eye.set(.132,1.86,(small?3.91:this.gift?2.739:2.28)+.175*drift)
      c.fov=small?54:36
    }else if(two){
      eye.set(.607+.287*drift,2.06-.18*offer,(small?6.27:4.204)+.284*drift)
      aim.set(-.12,1.227,.154);c.fov=small?54:39
    }else if(hero){
      eye.set(-.863+.135*drift,1.831,(small?4.34:2.526)+.268*drift)
      aim.set(.827,1.356,.041);c.fov=small?51:38
    }else{
      eye.set(1.121,2.246,(small?4.15:2.851)+.231*drift)
      aim.set(-.647,1.739,.558);c.fov=small?53:39
    }
    this.look(c)
    if(two){
      anchor.set(0,1.37,.26)
      framing.fit(c,this.court.localToWorld(anchor),0,[1.264,.435,nod?-.656:-.961,.394])
    }else if(close){
      framing.fit(c,this.court.localToWorld(anchor.copy(twig.position)),0,this.gift?[.765,.46,-.281,.046]:[.415,.03,-.33,.03])
    }else{
      const who=hero?frog:dog
      anchor.copy(who.root.position)
      anchor.y+=hero?1.587:1.52
      framing.face(c,hero?'frog':'dog',this.court.localToWorld(anchor),who.root.rotation.y)
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return {distance:eye.distanceTo(aim)-(two?.18:hero?.23:close?0:.54),aperture:two?.51:close?1.17:.93}
  }
}
