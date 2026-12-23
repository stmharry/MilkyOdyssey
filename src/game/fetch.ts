import {t} from '../i18n/family.ts'
import * as T from 'three'
import { bouquet,branch,cosmos,guideArc,postbox } from '../art/branch.ts'
import { dropShadow } from '../art/mesh.ts'
import type { Actor } from '../art/contracts.ts'
import { clamp,decay,distance,heading,smooth,turn,type XZ } from '../engine/math.ts'
import type { Adventure } from './adventure.ts'
import { el } from '../ui/shell.ts'
import { line,prose,type Line } from './director.ts'
import { glow } from './dew.ts'
import { GrassLetter } from './grass-letter.ts'
import type { Locality,Objective,PointOfInterest } from './locality.ts'
import { atMark,crease,firstCatch,Flight,flowerbeds,sight,throwTime,wait } from './throw.ts'

type Phase='rest'|'wind'|'out'|'carry'|'ready'|'throw'|'chase'|'back'|'give'
type Bed=typeof flowerbeds[number]
const {sin,cos,PI}=Math
// Look past the throwing hand so the nearest daisies stay visible.
const shoulder=.654

/** A small game played on the ordinary hillside. Only the handover and
 * delivered throws are saved. Leaving in mid-air always leaves a branch
 * at the postbox, never a time-dependent save or an orphaned item. */
export class Fetch {
  phase:Phase='rest'
  private age=0
  private hold=0
  private cancel=0
  private first=true
  private twig=branch()
  private keepsake?:ReturnType<typeof bouquet>
  private light=glow(0xffc066,1.94)
  private shade=dropShadow()
  private arc=guideArc()
  private flowers:ReturnType<typeof cosmos>[]=[]
  private tip=new T.Vector3()
  private reach=new T.Vector3()
  private flight=new Flight()
  private dog=new T.Vector3()
  private runFrom=new T.Vector3()
  private runTo=new T.Vector3()
  private yaw=0
  private speed=0
  private leap=0
  private pitch=0
  private lastStep=0
  private bed?:Bed
  private jaw?:T.Object3D
  private palm?:T.Object3D
  private field=new T.Group()
  private scene=false
  private get land(){return this.g.world.land}
  private get book(){return this.g.book}
  get active(){return this.phase!=='rest'}
  get aiming(){return this.phase==='ready'}
  get occupied(){return this.aiming||this.phase==='throw'||this.phase==='chase'||this.phase==='back'||this.phase==='give'}
  center(){
    if(!this.aiming)return false
    this.g.camera.reset(shoulder)
    this.g.camera.pitch=.517
    return true
  }
  hint(){
    if(!this.aiming){this.g.ui.toast(this.village.objective.label);return}
    const open=flowerbeds.findIndex(b=>!this.book.data.found.includes(b.id))
    this.g.ui.toast([t('aimWhite'),t('aimPink'),t('aimGold')][open]??t('barkFlat'))
  }
  get power(){return this.aiming?this.hold/throwTime:0}
  private get paired(){return this.g.party.leadId==='frog'&&this.g.party.buddyId==='dog'}
  private get petals(){return flowerbeds.filter(b=>this.book.data.found.includes(b.id)).length}
  constructor(private g:Adventure,private village:Locality,private box:ReturnType<typeof postbox>,
    readonly site:PointOfInterest,private target:PointOfInterest){
    village.root.add(this.field)
    this.field.add(this.arc.root,this.light,this.twig,this.shade)
    for(const [i,b] of flowerbeds.entries()){
      const y=this.land.floor(b.x,b.z)
      const plant=cosmos(b.color,(x,z)=>this.land.floor(x+b.x,z+b.z)-y,i)
      plant.position.set(b.x,y,b.z)
      this.field.add(plant)
      this.flowers.push(plant)
    }
    site.enabled=()=>!this.scene&&(!this.active||this.aiming&&this.book.has('fetch'))
    target.enabled=()=>false
    this.arc.root.visible=this.light.visible=this.shade.visible=false
    this.update(0)
  }
  private floor(p:XZ,out:T.Vector3,h=0){
    return out.set(p.x,this.land.floor(p.x,p.z)+h,p.z)
  }
  private updateGoal(){
    this.village.refresh()
    this.g.status()
  }
  refresh(){
    if(this.active&&!this.paired)this.dismiss()
    if(!this.keepsake&&this.petals===3){
      const bunch=this.keepsake=bouquet()
      bunch.position.set(.23,.79,-.255)
      bunch.rotation.y=1.036
      this.site.root.add(bunch)
    }
    this.site.label=this.aiming?t('stowStick'):this.book.has('twigBack')?t('throwAgain'):t('readStump')
  }
  get objective():Objective|undefined{
    const point=this.target
    switch(this.phase){
      case 'wind':case 'out':return {label:t('fetchRibbon'),point}
      case 'carry':return {label:t('fetchReturn'),point}
      case 'ready':return {label:t('fetchAim')}
      case 'throw':case 'chase':return {label:t('fetchChase')}
      case 'back':case 'give':return {label:t('fetchWait'),point}
    }
  }
  journal(){
    const b=this.book
    const next=b.has('fetch')?t('fetchDone'):b.has('twigBack')?
      t('fetchPaw'):t('fetchLetter')
    return `<div class="record"><h3>${t('fetchJournal',{n:this.petals})}</h3><p>${next}</p>
      <p class="dim">${t('fetchHow')}</p>
      <p>${flowerbeds.map(f=>(b.data.found.includes(f.id)?'✿ ':'◇ ')+f.name).join('　')}</p></div>`
  }
  offer(){
    const g=this.g
    if(this.active){this.leave();return}
    if(g.fight.activeFight||g.party.fusion.active||g.party.powers.moving){
      g.ui.toast(t('fetchBusy'));return
    }
    if(this.book.has('twigBack')&&this.paired){this.play();return}
    const first=!this.book.has('twigBack')
    let accept=false
    const ask:Line={...line('dog',t('dogInvite')),choices:[
      {label:this.paired?t('fetchAccept'):t('fetchSwitch'),reply:first?[line('frog',t('fetchHands'))]:[],onChoose:()=>accept=true},
      {label:t('fetchTea'),reply:[prose(t('breezyHill'),t('teaCold'),'far')]},
    ]}
    this.show(false,first?[
      prose(t('fetchTitle'),t('fetchWet'),'far'),
      prose(t('fetchTo'),t('fetchTeeth'),'prop'),
      line('frog',t('fetchStay')),ask,
    ]:[ask],()=>{if(accept)this.play()})
  }
  private show(ending:boolean,lines:Line[],done:()=>void,gift=false){
    const g=this.g
    this.scene=true
    this.field.visible=false
    g.director.stage=new GrassLetter(g,this.site.root,ending,gift)
    g.director.begin(this.site.root,lines,()=>{
      this.scene=false
      this.field.visible=true
      done();this.updateGoal()
    })
  }
  private play(){
    const {party}=this.g
    if(!this.paired){
      party.select('lead','frog')
      party.select('partner','dog')
    }
    if(!this.paired||!party.buddy)return
    party.trace=undefined
    this.jaw=party.buddy.root.getObjectByName('bite')
    this.palm=party.lead.root.getObjectByName('palm.-1')
    this.place()
    this.first=!this.book.has('twigBack')
    if(this.first){
      this.g.fight.stow()
      this.floor(wait,this.dog)
      this.speed=this.pitch=this.leap=0
      this.bed=undefined
      this.yaw=heading(wait,crease)
      this.floor(firstCatch,this.target.root.position)
      this.phase='wind';this.age=0
    }else this.prepare()
    this.updateGoal()
  }
  private place(){
    this.g.motor.reset(crease)
    this.g.camera.reset(0)
    this.g.camera.pitch=.353
    this.g.input.clear()
    this.cancel=this.g.input.attackInterrupted
    this.hold=0
    this.lastStep=0
  }
  private prepare(){
    this.g.fight.stow()
    this.first=false
    this.phase='ready';this.age=0
    this.center()
    this.floor(wait,this.dog)
    this.yaw=heading(wait,crease)
    this.speed=this.leap=this.pitch=0
    this.bed=undefined
    this.aim(0)
  }
  reset(){if(this.active){this.dismiss();this.updateGoal()}}
  private dismiss(){
    if(this.g.party.buddyId==='dog'&&this.g.party.buddy){
      const r=this.g.party.buddy.root.rotation
      r.set(0,r.y,0,'YXZ')
    }
    this.phase='rest'
    this.jaw=this.palm=undefined
    this.hold=0;this.bed=undefined
    this.arc.root.visible=this.light.visible=this.shade.visible=false
  }
  private leave(){
    this.dismiss()
    this.g.party.place()
    this.g.ui.toast(t('fetchLeave'))
    this.updateGoal()
  }
  private change(to:Phase){
    this.phase=to;this.age=this.lastStep=0
    this.updateGoal()
  }
  private launch(){
    const {flight,yaw}=this
    this.tip.copy(this.dog)
    this.tip.y+=1.23
    this.tip.x+=sin(yaw)*.74;this.tip.z+=cos(yaw)*.74
    flight.set(this.tip,this.floor(firstCatch,this.reach,.161),1.047)
    this.g.audio.play('toss',-.26,.91,.94)
    this.change('out')
  }
  private tossed(){
    const t=this.flight.at(this.age,this.twig.position)
    this.twig.rotation.set(t*PI*2,.18+t*PI*2,.16*sin(t*PI*2),'YXZ')
    if(this.age>=this.flight.seconds&&this.first){
      this.first=false
      this.g.audio.play('twig',.16,.7,.84)
    }
    const p=this.g.motor.position
    this.yaw=turn(this.yaw,heading(wait,t<.88?firstCatch:p),.11)
    if(t>.56&&distance(p,this.twig.position)<1.32&&Math.abs(p.y+1.19-this.twig.position.y)<1.44){
      this.g.audio.play('twig')
      this.floor(crease,this.target.root.position)
      this.change('carry')
    }
  }
  private aim(dt:number){
    const {motor:m,camera,input:h,audio}=this.g
    const held=h.held('attack'),tap=h.pressed('attack')
    const abort=this.cancel!==h.attackInterrupted||!!m.roll||!m.grounded
    this.cancel=h.attackInterrupted
    if(abort)this.hold=0
    const letGo=!abort&&!held&&(tap||this.hold>0)
    if(tap||held&&this.hold===0)el('toast').hidden=true
    const old=this.hold
    if(held&&!abort)this.hold=Math.min(throwTime,this.hold+dt)
    if(old<throwTime&&this.hold===throwTime){
      audio.play('chime',0,.48,1.42)
      h.haptics.pulse('ready')
    }
    const hit=sight(camera.yaw-shoulder,this.hold,this.reach)
    if(this.bed!==hit&&hit&&dt){
      audio.play('bell',0,.36,.935+.148*flowerbeds.indexOf(hit))
      h.haptics.pulse('charge')
    }
    this.bed=hit
    this.floor(this.reach,this.reach,1.558)
    const a=heading(m.position,this.reach)
    if(m.grounded&&!m.roll)m.facing=a
    this.pitch=.15+.58*this.power
    this.g.fight.pose.charge=this.pitch
    this.tip.set(m.position.x+.714*sin(a)-.42*cos(a),m.position.y+1.45,m.position.z+.714*cos(a)+.42*sin(a))
    this.flight.set(this.tip,this.reach,Math.max(.827,(distance(wait,this.reach)-.67)/7.49+.213))
    this.yaw=turn(this.yaw,heading(wait,this.reach),decay(4.5,dt))
    if(letGo)this.change('throw')
  }
  private toss(){
    const t=smooth(.014,.195,this.age)
    const {pose}=this.g.fight
    pose.punch=-.59*t;pose.charge=this.pitch*(1-t)
    if(this.age<.19)return
    this.g.audio.play('toss',.15,1,1.14-this.hold*.35)
    this.floor(crease,this.target.root.position)
    const d=distance(wait,this.reach),end=this.runTo
    this.runFrom.copy(this.dog)
    this.yaw=heading(wait,this.reach)
    end.lerpVectors(this.runFrom,this.reach,1-.724/d)
    this.floor(end,end)
    this.change('chase')
  }
  private chase(dt:number){
    const {dog,age,runFrom,runTo,flight}=this
    const t=flight.at(age,this.twig.position)
    this.twig.rotation.set(t*2*PI,.45+t*PI*2,.351*sin(t*2*PI),'YXZ')
    const s=clamp((age-.137)/(flight.seconds-.137))
    const acceleration=s<.2?s*s/.36:(s-.1)/.9
    const before=this.tip.copy(dog)
    dog.lerpVectors(runFrom,runTo,acceleration)
    this.speed=distance(before,dog)/dt
    this.leap=smooth(flight.seconds-.254,flight.seconds,age)
    this.floor(dog,dog,.459*this.leap)
    this.g.fight.pose.punch=-.59*(1-smooth(0,.228,age))
    if(t<1)return
    this.g.audio.play('twig',.037,.89,1.175)
    if(this.bed){
      this.g.effects.burst('bell',this.reach,0,.61,this.bed.color)
      this.g.audio.play('bell',-.13,.66,1.03+.14*flowerbeds.indexOf(this.bed))
    }
    this.runFrom.copy(dog)
    this.floor(wait,this.runTo)
    this.change('back')
  }
  private returnToPlayer(dt:number){
    const {dog,runFrom,runTo,age}=this
    const s=clamp((age-.292)*5.74/distance(runFrom,runTo))
    const before=this.tip.copy(dog)
    dog.lerpVectors(runFrom,runTo,s)
    this.speed=distance(before,dog)/dt
    this.leap=1-smooth(.01,.279,age)
    this.floor(dog,dog,.459*this.leap)
    this.yaw=turn(this.yaw,heading(runFrom,runTo),decay(12.3,dt))
    if(s>=1)this.change('give')
  }
  private deliver(){
    this.yaw=turn(this.yaw,heading(wait,this.g.motor.position),.17)
    if(this.age<.54||!atMark(this.g.motor.position)||!this.g.motor.grounded)return
    const bed=this.bed,g=this.g
    this.dismiss()
    const fresh=!!bed&&!this.book.data.found.includes(bed.id)
    const final=fresh&&this.petals===2
    const collect=()=>{
      const first=!this.book.has('fetch')
      const coins=(first?36:0)+(bed&&this.book.find(bed.id,9)?9:0)
      if(first){this.book.mark('fetch');this.book.data.coins+=36;g.party.gain(4,'dog')}
      if(final)g.party.gain(2,'dog')
      const text=bed?bed.name+'　'+this.petals+' / 3':t('fetchDelivered')
      g.ui.toast(coins?t('fetchCoins',{message:text,n:coins}):text,2200)
      g.audio.play(final?'win':coins?'quest':'chuckle')
      g.save()
    }
    if(this.book.has('fetch')&&!final){
      collect();this.play();return
    }
    let again=false
    const lines:Line[]=final?[
      prose(t('threeFlowers'),t('fetchBouquet'),'far'),
      prose(t('fetchSigned'),t('fetchBites'),'prop'),
      line('frog',t('fetchDrool')),
      line('dog',t('dogLaugh')),
      line('frog',t('fetchBoth')),
    ]:[
      prose(t('breezyHill'),t('fetchLook'),'far'),
      line('frog',t('fetchFeet')),line('dog',t('dogLongLaugh')),
      prose(t('fourthLetter'),t('fetchMore'),'prop'),
      line('frog',t('fetchChair')),
    ]
    lines.push({...line('dog',t('dogAgain')),choices:[
      {label:t('fetchNow'),reply:[],onChoose:()=>again=true},
      {label:t('fetchTomorrow'),reply:[]},
    ]})
    this.show(true,lines,()=>{collect();if(again)this.play()},final)
  }
  step(dt:number){
    if(!this.active)return
    const {motor:m,fight:f}=this.g
    const p=m.position
    if(!this.paired||distance(crease,p)>10.53||f.activeFight){this.leave();return}
    this.age+=dt
    switch(this.phase){
      case 'wind':
        this.yaw=turn(this.yaw,heading(wait,firstCatch),decay(this.age<.39?0:9.1,dt))
        if(this.age>=1.116)this.launch()
        break
      case 'out':this.tossed();break
      case 'carry':
        this.yaw=turn(this.yaw,heading(wait,p),decay(9,dt))
        if(atMark(p)&&m.grounded&&!m.roll){
          this.book.mark('twigBack')
          this.place();this.prepare();this.updateGoal()
          this.g.audio.play('chuckle',-.31,.854,1.014)
          this.g.save()
        }
        break
      case 'ready':
        if(distance(crease,p)>1.84){this.hold=0;this.change('carry')}
        else this.aim(dt)
        break
      case 'throw':this.toss();break
      case 'chase':this.chase(dt);break
      case 'back':this.returnToPlayer(dt);break
      case 'give':this.deliver();break
    }
    if(this.speed>1&&!this.leap&&this.age>=this.lastStep){
      this.g.audio.play('step',-.31,.45,1.476)
      this.lastStep=this.age+.127
    }else if(!this.speed)this.lastStep=0
  }
  private grip(joint:T.Object3D|undefined,angle:number,z:number){
    if(!joint)return
    joint.getWorldPosition(this.twig.position)
    this.twig.rotation.set(0,angle,z,'YXZ')
  }
  buddy(actor:Actor,dt:number){
    const {dog,yaw,twig,phase,age}=this
    actor.root.position.copy(dog)
    const s=sin(yaw),c=cos(yaw)
    const slopeX=(this.land.floor(dog.x+.22,dog.z)-this.land.floor(dog.x-.22,dog.z))/.44
    const slopeZ=(this.land.floor(dog.x,dog.z+.22)-this.land.floor(dog.x,dog.z-.22))/.44
    const plant=1-.91*this.leap
    actor.root.rotation.set(-(slopeX*s+slopeZ*c)*plant,yaw,(slopeX*c-slopeZ*s)*plant,'YXZ')
    const h=actor.root.getObjectByName('head')!,b=actor.root.getObjectByName('body')!
    const check=phase==='chase'?smooth(.01,.31,age)-smooth(.31,.63,age):0
    const scoop=phase==='wind'?smooth(.38,.84,age)-smooth(.84,1.1,age):0
    const flick=phase==='wind'?smooth(.84,1.126,age):phase==='out'?1-smooth(0,.51,age):0
    const offer=phase==='give'?smooth(.06,.417,age):0
    actor.detail?.(false)
    actor.animate(dt,{speed:this.speed,air:this.leap})
    const glance=clamp(turn(yaw,heading(dog,this.g.motor.position),1)-yaw,-1.15,1.15)*check
    h.rotation.set(.336*scoop-.383*flick+.176*offer-.16*this.leap,glance,-.069*scoop,'YXZ')
    b.rotation.y+=.124*glance
    b.rotation.x+=.16*scoop-.176*flick
    if(phase==='wind'||phase==='give'||phase==='back'){
      this.grip(this.jaw,yaw,-.058)
      if(phase==='back')twig.position.lerp(this.flight.to,1-smooth(0,.09,age))
    }else if(phase==='chase'){
      this.jaw?.getWorldPosition(this.tip)
      const catchTime=this.flight.seconds
      const grip=smooth(catchTime-.137,catchTime,age)
      twig.position.lerp(this.tip,grip)
      twig.rotation.y=turn(twig.rotation.y,yaw,grip)
    }
  }
  update(t:number){
    const {phase,twig,box,field,arc,target}=this
    const far=distance(this.g.motor.position,box.root.position)>42
    field.visible=!this.scene&&!far
    box.root.visible=!this.scene&&!far
    if(!field.visible)return
    const small=this.g.saveData.settings.reduced
    const bob=small?0:sin(t*3.15)
    const resting=!this.active
    box.light.visible=resting&&!this.book.has('fetch')
    box.light.position.y=.975+.062*bob
    for(const [i,plant] of this.flowers.entries()){
      const found=this.book.data.found.includes(flowerbeds[i].id)
      plant.visible=found||this.active
      if(plant.visible)plant.scale.y=(found?1.36:1)+(small?0:.04*sin(i+t*2.24))
    }
    this.light.visible=phase==='out'||phase==='carry'||phase==='give'||phase==='back'||phase==='chase'
    this.shade.visible=phase==='out'||phase==='chase'
    twig.visible=true
    arc.root.visible=this.aiming||phase==='throw'
    if(resting){
      twig.position.copy(box.root.position)
      twig.position.y+=.735;twig.position.z+=.056
      twig.rotation.set(-.06,-.15,.028,'YXZ')
    }else if(phase==='carry'||this.aiming||phase==='throw'){
      this.grip(this.palm,this.g.motor.facing+.8,.421)
    }
    if(this.light.visible){
      const inFlight=phase==='out'||phase==='chase'
      this.light.position.copy(inFlight?twig.position:target.root.position)
      this.light.position.y+=inFlight?.314:1.16+.074*bob
      this.light.material.uniforms.scale.value=phase==='chase'?1.12:1.94
    }
    if(this.shade.visible){
      this.floor(twig.position,this.shade.position,.063)
      this.shade.scale.set(.699,.32,1)
      this.shade.rotation.z=twig.rotation.y
    }
    if(arc.root.visible){
      const end=arc.marker.position
      this.floor(this.flight.to,end,.367+.028*bob)
      arc.marker.rotation.y=small?0:t*.776
      arc.marker.scale.setScalar(this.bed?1.166:.832)
      arc.tips.material.color.set(this.bed?0xffed87:0xfffbea)
      for(let i=0;i<arc.tips.count;i++){
        const u=(i+1)/(arc.tips.count+.25)
        this.flight.at(u*this.flight.seconds,this.tip)
        arc.dot(i,this.tip,.043+.013*u)
      }
    }
  }
}
