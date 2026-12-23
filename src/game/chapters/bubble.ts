import { t } from '../../i18n/city.ts'
import * as T from 'three'
import { bubbleRun, callBuoy, channel, raisedAnswer } from '../../art/bubble.ts'
import { lunch } from '../../art/bubble-lunch.ts'
import { disposeTree,dropShadow } from '../../art/mesh.ts'
import { clamp, decay, distance, smooth } from '../../engine/math.ts'
import type { Motor } from '../../engine/physics.ts'
import { line, prose, type Line, type Stage } from '../director.ts'
import type { Expedition, Goal } from '../expedition.ts'
import type { Framing } from '../framing.ts'
import { createActor, taller } from '../souls.ts'

const {left,right,lip,back,roof,mouth,gap,arch,thornX,thornZ}=channel
const start='deep1:roll',target='deep1:answer'
const radius=.728

/** The net restrains rising air but a swimmer can go around and under
 * it. Drag dissipates the last stroke, so a glancing kick banks off
 * the rolled edge and a direct kick carries farther than a gentle nudge. */
export class Pocket {
  p=new T.Vector3(channel.x,roof-radius,channel.z)
  v=new T.Vector3()
  rising=false
  afloat=false
  squeeze=0
  private inside=false
  private rebound=0
  get size(){return radius+.222*smooth(roof-radius,0,this.p.y)}
  step(dt:number,m:Pick<Motor,'position'|'velocity'|'diving'>){
    const {p,v}=this
    this.squeeze*=Math.exp(-6*dt)
    this.rebound=Math.max(0,this.rebound-dt)
    if(this.afloat)return
    if(this.rising){
      // The narrowing throat of the opening funnels the rising pocket.
      const k=decay(3.36,dt)
      v.x+=(2.48*(mouth-p.x)-v.x)*k
      v.z+=(2.48*(arch-p.z)-v.z)*k
    }else{
      const dx=p.x-m.position.x,dz=p.z-m.position.z,d=Math.hypot(dx,dz)
      const close=m.diving&&Math.abs(m.position.y+1.02-p.y)<1.24&&d<1.43
      const speed=Math.hypot(m.velocity.x,m.velocity.z)
      const nudge=(dx*m.velocity.x+dz*m.velocity.z)/Math.max(d,.01)
      const tap=close&&!this.inside&&nudge>.32&&speed>.64
      if(close&&nudge>.18&&d>.01&&!this.rebound){
        const strength=(tap?1.19:1.12)*Math.min(9.8,speed)*Math.sqrt(nudge/speed)
        const gain=tap?1:decay(21,dt)
        v.x+=(strength*(dx/d*.43+.57*m.velocity.x/speed)-v.x)*gain
        v.z+=(strength*(dz/d*.43+.57*m.velocity.z/speed)-v.z)*gain
        if(tap){
          v.y=-.23*strength
          this.squeeze=.21
        }
      }
      this.inside=close||this.inside&&d<1.76
      v.x*=Math.exp(-2.27*dt);v.z*=Math.exp(-2.27*dt)
      p.x+=v.x*dt;p.z+=v.z*dt
      if(Math.hypot(p.x-thornX,p.z-thornZ)<1.49)return 'burst'
      if(p.z<=lip&&Math.abs(p.x-mouth)<gap-.35){
        this.rising=true
        v.x*=.37;v.z*=.37
        return 'free'
      }
      const x=clamp(p.x,left+radius,right-radius)
      const z=clamp(p.z,lip+(Math.abs(p.x-mouth)<gap-.35?0:radius),back-radius)
      if(x!==p.x||z!==p.z){
        if(x!==p.x)v.x=Math.sign(x-p.x)*Math.max(2.15,Math.abs(v.x)*.62)
        if(z!==p.z)v.z=Math.sign(z-p.z)*Math.max(2.15,Math.abs(v.z)*.62)
        p.x=x;p.z=z;this.squeeze=.17;this.rebound=.21
        return 'bank'
      }
      if(tap)return 'tap'
    }
    v.y+=(9.56-2.96*v.y)*dt
    p.y+=v.y*dt
    if(!this.rising){
      if(p.y>roof-radius){v.y=0;p.y=roof-radius}
    }else{
      p.x+=v.x*dt;p.z+=v.z*dt
      if(p.y>=.084){
        p.y=.084;this.afloat=true;this.squeeze=.31
        return 'surface'
      }
    }
  }
}

function rollCall(){
  const call=prose(t('ferryName'),t('passengerCall'))
  const opening=[
    call,
    line('fish',t('answerStuck')),
    line('fish',t('bubbleLesson')),
  ]
  const voice=prose(t('fishBubble'),t('here'))
  const leg=prose(t('lunchName'),t('knock'))
  const reply=[
    call,voice,
    line('frog',t('whyAnswer')),
    line('fish',t('returnedFavor')),
    line('fish',t('saveLunch')),
    leg,line('fish',t('youCame')),
    line('fish',t('sayItYourself')),
  ]
  return {call,voice,leg,opening,reply}
}

// Keep both tips of the forked tail and the short fins in the wide
// shot. The passenger never appears. Only the chicken leg moves.
class RollCall implements Stage {
  // Keep the same Line objects for dialogue, camera cuts and audio throughout this scene.
  private readonly script=rollCall()
  get lines(){return this.arrived?this.script.reply:this.script.opening}
  private floor=new T.Group()
  private fish=createActor('fish')
  private meal=lunch()
  private echo=raisedAnswer()
  private last?:Line
  private age=-1
  constructor(private r:Expedition,buoy:T.Group,private arrived:boolean){
    this.floor.position.copy(buoy.position)
    this.floor.position.y=0
    this.floor.position.x+=1.98
    this.fish.root.position.set(-.721,.313,0)
    const shadow=dropShadow()
    shadow.position.set(-.72,.308,0)
    shadow.scale.set(.52,.45,.61)
    this.floor.add(this.fish.root,this.meal.root,shadow,this.echo)
    r.root.add(this.floor)
  }
  frame(camera:T.PerspectiveCamera,l:Line,dt:number,t:number,still:boolean,framing:Framing){
    const g=this.r.g
    const {call,voice,leg,reply}=this.script
    if(this.last!==l){
      this.age=-1;this.last=l
      if(l===call)g.audio.play('ferry',-.3,.6,1.14)
      if(l===voice)g.audio.play('bubbleReply',-.18)
    }
    this.echo.visible=l===voice
    if(this.echo.visible){
      const blow=still?1:smooth(0,.31,t)
      this.echo.position.set(-1.98,1.82,.49+.21*blow)
      this.echo.scale.setScalar(.33+.45*blow+(still?0:.16*Math.sin(13*t)*Math.exp(-2*t)))
    }
    const picked=this.arrived&&reply.indexOf(l)>reply.indexOf(leg)
    const grab=l===leg
    if(grab&&this.age<.34&&t>=.34)g.audio.play('clasp',.32,1.05,1.34)
    this.age=t
    this.meal.lift(picked||grab&&still?2:grab?t:-1)
    const face=grab?still?1:smooth(.55,1.06,t):picked?1:0
    const host=this.fish.root
    host.rotation.y=(l===call?-.6:-.16)+.918*face
    this.fish.animate(dt,{mouth:l.actor==='fish'?g.director.mouth:0,glance:face,stance:'walk'})
    const wide=l===call||l===voice
    const reveal=grab||picked
    const center=new T.Vector3(wide?-1.15:reveal?-.175:-.68,wide?1.12:.991,.033).add(this.floor.position)
    const drift=still?0:.19*Math.exp(-1.3*t)
    camera.position.copy(center).add(new T.Vector3(wide?.6:-.29,wide?.32:.19,(wide?4.58:reveal?3.68:2.055)+drift))
    camera.lookAt(center)
    camera.fov=(wide?43:reveal?42:36)+(camera.aspect<1.2?20:0)
    framing.fit(camera,center,0,wide?[1.38,.42,-.82,.5]:reveal?[.72,.17,-.592,.31]:[.586,.161,-.481,.29])
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {distance:camera.position.distanceTo(center),aperture:.44}
  }
  dispose(){disposeTree(this.floor)}
}

export function bubblePost(r:Expedition,dive:()=>boolean){
  const g=r.g,m=g.motor
  let buoy:ReturnType<typeof callBuoy>|undefined
  let works:ReturnType<typeof bubbleRun>|undefined
  let pocket:Pocket|undefined
  let retry=0,spring=0,ring=10,landing=false
  const blocked=()=>g.fight.activeFight||!!g.fight.boss||g.party.fusion.active||g.party.powers.moving
  function reset(){
    pocket=undefined;landing=false;retry=spring=0
    r.refresh();g.status()
  }
  function speak(done:boolean,after?:()=>void){
    const stage=new RollCall(r,buoy!.root,done)
    g.director.stage=stage
    r.say(start,stage.lines,after)
  }
  function use(){
    if(blocked()||m.diving)return
    if(pocket){reset();return}
    if(!r.travelling('fish')){r.notice(t('chooseFish'));return}
    const begin=()=>{
      m.facing=Math.PI
      pocket=new Pocket()
      ring=10
      g.camera.reset(0)
      if(!dive()){
        reset()
        return
      }
    }
    if(r.has('answered'))begin()
    else speak(false,begin)
  }
  function refresh(){
    if(!r.complete)return
    if(!buoy){
      buoy=callBuoy()
      const label=()=>pocket?t('stopRollCall'):r.has('answered')?t('answerAgain'):t('ferryRollCall')
      const post=r.spot(start,label,use,buoy,()=>!m.diving&&m.grounded&&!blocked(),1.64,2.38)
      post.root.position.set(channel.x,.04,11.47)
      const aim=r.spot(target,'',()=>{},{root:new T.Group()},()=>false,0)
      aim.root.position.set(mouth,0,arch)
      g.camera.forget(aim.root)
    }
    if(pocket&&!works){works=bubbleRun();r.root.add(works.root)}
    if(works)works.root.visible=!!pocket
  }
  function coda():Goal|undefined{
    if(!pocket)return
    if(landing)return [t('listenReply')]
    if(pocket.afloat||pocket.rising)return m.diving?[t('followBubble')]:[t('bounceBell'),target]
    if(!m.diving)return [t('diveForBubble'),start]
    return [t('pushBubble')]
  }
  function step(dt:number){
    if(!pocket)return
    if(blocked()||Math.hypot(m.position.x,m.position.z-6)>13.5||!r.travelling('fish')){
      reset();return
    }
    const {p}=pocket
    if(landing){
      ring+=dt
      if(m.grounded){
        reset()
        speak(true)
      }
      return
    }
    if(retry>0){
      retry-=dt
      if(retry<=0){
        pocket=new Pocket()
        g.audio.play('pour',0,.73,1.21)
        g.effects.burst('bell',pocket.p,0,.61)
      }
      return
    }
    const event=pocket.step(dt,m)
    if(event==='burst'){
      g.audio.play('snap',0,.89,.8)
      g.effects.burst('splash',p,0,.91)
      g.ui.toast(t('burst'),1150)
      retry=1.16
    }else if(event==='bank')g.audio.play('boards',0,.47,1.41)
    else if(event==='tap')g.audio.play('toss',0,.77,.83+m.speed*.063)
    else if(event==='free'){
      g.audio.play('chime',0,1,.76)
      r.refresh();g.status()
    }else if(event==='surface'){
      g.audio.play('splash')
      g.effects.burst('splash',p,0,1.3)
    }
    if(!pocket.afloat||m.diving||g.fight.active){
      spring=0
      return
    }
    const d=distance(m.position,p)
    if(spring>0){
      spring+=dt
      if(m.velocity.y>0&&m.position.y+Math.min(2.79,1.22*taller(g.party.leadId))>=3.88&&d<1.11){
        m.velocity.y=-2.36
        ring=0;landing=true
        g.audio.play('bell',0,1.45,.81)
        g.effects.burst('bell',new T.Vector3(mouth,3.97,arch),0,1.53)
        if(!r.has('answered')){
          r.mark('answered')
          g.party.gain(2,'fish')
          g.save()
        }
        r.refresh();g.status()
      }else if(m.grounded){spring=0;g.audio.play('splash')}
    }else if(!m.grounded&&m.velocity.y<0&&m.position.y>=.51&&m.position.y<=.843&&d<1.01){
      spring=dt;pocket.squeeze=.48
      m.velocity.y=14.87
      g.effects.burst('splash',p,0,1.28)
      g.audio.play('toss',0,1.31,.66)
    }
  }
  // The ordinary chase ray runs into the submerged staircase, putting
  // the back of the swimmer between the camera and the message. Look
  // down through the seine, keeping the player's orbit and aim axes.
  const eye=new T.Vector3(),focus=new T.Vector3()
  function swimView(t:number,bubble:T.Vector3){
    const c=g.display.camera,p=m.position,a=g.camera.yaw
    const weight=smooth(-1.74,-3.23,p.y)*smooth(7.3,5.1,Math.abs(p.x))*smooth(-2,1,p.z)
    if(!weight)return
    const x=Math.sin(a),z=Math.cos(a),reach=clamp(g.camera.zoom*.39,2.32,3.6)
    const approach=smooth(8.8,12,p.z),side=2.47*approach
    eye.set(p.x+x*reach+z*side,-.274,p.z+z*reach-x*side)
    focus.set(p.x-x,-4.02-clamp(g.camera.pitch-.14,-.4,.72),p.z-z)
    c.position.lerp(eye,weight)
    c.lookAt(eye.copy(p).setY(p.y+1.04).lerp(focus,weight))
    // On small touch screens, a sideways push can hide the word under
    // Assist. Slide the lens toward that side without turning the orbit.
    if(g.input.touch&&innerWidth<740){
      const hand=g.input.rightStick?-1:1
      const across=(bubble.x-p.x)*z-(bubble.z-p.z)*x
      const lead=clamp(hand*across-.25,0,3)*.8
      c.translateX(hand*lead*smooth(740,590,innerWidth)*(1-approach)*weight)
    }
    c.fov+=(76-c.fov)*weight
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    if(r.objective.point)r.guide(t)
  }
  // Keep the takeoff, the hit and the waterline in a single shot.
  function bellView(t:number){
    const c=g.display.camera,p=m.position,a=g.camera.yaw
    const d=Math.hypot(p.x-mouth,p.z-arch)
    const weight=smooth(7.2,3.6,d)
    if(!weight)return
    const x=Math.sin(a),z=Math.cos(a)
    focus.set((mouth+p.x)*.5,2.71,(arch+p.z)*.5)
    const side=3.65*smooth(.2,2.5,d)
    eye.set(x*7.3+z*side,2.9+g.camera.pitch,z*7.3-x*side)
    const len=eye.length()
    eye.divideScalar(len)
    if(g.physics.clearLength(focus,eye,len)<len-.1)return
    eye.multiplyScalar(len).add(focus)
    c.position.lerp(eye,weight)
    c.lookAt(eye.copy(p).setY(p.y+1.47).lerp(focus,weight))
    c.fov+=(54-c.fov)*weight
    c.updateProjectionMatrix();c.updateMatrixWorld()
    if(r.objective.point||g.party.trace)r.guide(t)
  }
  function animate(t:number){
    if(!buoy)return
    const live=g.ui.mode==='playing'
    buoy.rock(t,!pocket&&live)
    if(!works||!pocket)return
    const {p}=pocket
    if(live&&m.diving)swimView(t,p)
    else if(live&&(pocket.rising||pocket.afloat))bellView(t)
    works.air.position.copy(p)
    if(pocket.afloat)works.air.position.y+=.051*Math.sin(3*t)
    works.draw(t,g.display.camera,m.diving,retry>0||landing?0:pocket.size,pocket.squeeze,ring,g.saveData.settings.reduced)
  }
  function record(){
    if(!r.complete)return ''
    const note=r.has('answered')?t('ferryComplete'):t('ferryClue')
    return '<div class="record"><h3>'+t('ferryRecord')+'</h3><p>'+note+'</p></div>'
  }
  return {refresh,step,coda,animate,record}
}
