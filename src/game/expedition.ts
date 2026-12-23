import {t as tr} from '../i18n/quests.ts'
import * as T from 'three'
import { Recollection,type Find } from './keepsake.ts'
import { echoChime } from '../art/windchime.ts'
import { bestTimes, purse, record } from './trial.ts'
import { chest } from '../art/town.ts'
import type { Prop } from '../art/contracts.ts'
import { distance } from '../engine/math.ts'
import type { Blow } from './attacks.ts'
import type { MotionEvent } from '../engine/physics.ts'
import type { Adventure } from './adventure.ts'
import type { Line } from './director.ts'
import { prose } from './director.ts'
import { Locality,type Label,type PointOfInterest } from './locality.ts'
import { ready,type Passage } from './travel.ts'
import { createActor,taller } from './souls.ts'
import { names,regions,chapters,type Role } from './roster.ts'
import { gardenNotes } from './seeds.ts'
import { glow } from './dew.ts'
import { travelSlip } from '../ui/travelbook.ts'
import { el } from '../ui/shell.ts'

export type Goal=[label:string,id?:string,invite?:Role]
export interface Story {
  arrival?:()=>import('./director.ts').Stage
  objective():Goal|undefined
  coda?:()=>Goal|undefined
  step?:(dt:number)=>void
  event?:(action:MotionEvent|Blow)=>void
  animate?:(t:number,dt:number)=>void
  useSkill?:(role:Role,partner:boolean)=>boolean
  refresh?:()=>void
  record?:()=>string
  finish?:()=>void
}
export interface Chapter{
  id:number
  start:string
  title:string
  intro:Line[]
  boss:Line[]
  outro:Line[]
  keepsake:Find
  memories:[string,string,string]
  play:(r:Expedition)=>Story
}
export class Expedition extends Locality {
  readonly story:Story
  readonly id:number
  private actors:{role:Role;poi:PointOfInterest}[]=[]
  private animation:Prop[]=[]
  private pulse=new T.Group()
  private chime?:ReturnType<typeof echoChime>
  private bell=glow(0xffcb58,3.8)
  get region(){return this.pack.region}
  get ch(){return this.pack.chapter}
  get g(){return this.game}
  get state(){return this.book.data}
  get complete(){return this.book.has('chapter'+this.id)}
  get defeated(){return this.book.has('boss'+this.id)}
  get canReplay(){return this.complete&&(this.id!==6||this.has('meal'))}
  get bossName(){return this.region.points.seal[2]}
  get next(){return this.id===6?0:this.id+1}
  get battleLines(){return this.ch.boss}
  private key(k:string){return 'r'+this.id+'/'+k}
  has(k:string){return this.book.has(this.key(k))}
  mark(k:string){this.book.mark(this.key(k))}
  constructor(g:Adventure,readonly pack:Passage){
    super(g)
    this.id=this.ground.id
    const {points,arena}=this.region
    const door=(id:'back'|'next',label:Label,dest:number)=>{
      const [x,z]=points[id]
      const mark=this.point(id,label,new T.Group(),x,z,()=>void g.travel.go(dest),1.54,3.43)
      mark.enabled=()=>id==='back'||(this.complete&&ready(dest))
      g.camera.forget(mark.root)
    }
    door('back',()=>tr('goBack',{place:regions[this.id-1]}),this.id-1)
    door('next',()=>tr('goNext',{place:regions[this.next]}),this.next)
    this.pulse.add(this.bell)
    this.bell.position.y=.82
    const sigil=this.point('seal',()=>tr('wake'),this.pulse,points.seal[0],points.seal[1],()=>this.canReplay?this.offer():g.fight.invite(),.71,3.25)
    sigil.enabled=()=>this.canReplay||!this.complete&&!this.defeated&&!this.story.objective()
    const finish=this.region.landmark('relic',this.id+781)
    this.animation.push(finish)
    const last=this.point('sealAfter',()=>tr('checkSeal'),finish.root,arena.center.x,arena.center.z,()=>this.won(),1.33,3.13)
    last.enabled=()=>this.defeated&&!this.complete&&!g.fight.boss
    for(const [i,[x,z]] of this.region.secrets.entries()){
      const key='memory'+this.id+'/'+i
      const item=chest(this.state.found.includes(key))
      item.root.rotation.y=Math.atan2(-x,-z)
      const poi=this.point(key,()=>tr('openChest'),item.root,x,z,()=>{
        if(!this.book.find(key,32))return
        g.audio.play('chest')
        g.effects.burst('coin',item.root.position,0,1.1)
        this.talk(key,[prose(this.region.secrets[i][2],this.ch.memories[i],'prop')],()=>g.ui.toast(tr('memory')))
      },1.07,2.52)
      poi.enabled=()=>!this.state.found.includes(key)
      this.local.push({point:poi,animate:dt=>item.animate(dt,!poi.enabled())})
    }
    this.story=this.ch.play(this)
    this.refresh()
  }
  friend(role:Role,talk:()=>void,at:string=role){
    const [x,z]=this.region.points[at]
    const actor=createActor(role)
    actor.root.rotation.y=Math.atan2(-x,z<0?-z:9)
    const point=this.guest(at,()=>names[role],actor,x,z,talk,taller(role))
    this.actors.push({role,poi:point})
    return point
  }
  spot(id:string,label:Label,use:()=>void,prop?:Prop,enabled?:()=>boolean,height=1.26,radius=2.59){
    const [x,z]=this.region.points[id.split(':',1)[0]]
    const model=prop??this.region.landmark('relic',this.id*125+this.points.length)
    const p=this.point(id,label,model.root,x,z,use,height,radius)
    if(enabled)p.enabled=enabled
    if(model.update)this.animation.push(model)
    return p
  }
  say(id:string,lines:Line[],done?:()=>void){this.talk(id,lines,done)}
  award(key:string,n:number,label:string){this.reward(this.key(key),n,label)}
  notice(s:string){this.g.ui.toast(s,2900)}
  recruit(role:Role,auto=true){
    this.g.party.recruit(role,auto)
    this.g.party.gain(2,role)
    this.award('join-'+role,38,tr('joined',{name:names[role]}))
  }
  joined(r:Role){
    return this.state.run===1?this.state.party.includes(r):this.has('join-'+r)
  }
  travelling(r:Role){return this.g.party.has(r)}
  range(id:string){return distance(this.g.motor.position,this.get(id).root.position)}
  update(){this.refresh();this.g.status();this.g.save()}
  arrive(){
    const door=this.get(this.ch.start)
    this.g.director.stage=this.story.arrival?.()
    this.g.director.begin(door.root,this.ch.intro,()=>this.update(),1.4)
  }
  private offer(){
    if(!this.chime){
      this.chime=echoChime(this.id)
      this.pulse.add(this.chime.root)
    }
    if(record(this.state,this.id))this.g.audio.ring(this.id)
    let again=false,reread=false
    this.talk('seal',[{
      ...prose(this.bossName+'　｜　'+tr('trial'),tr('echo',{best:bestTimes(this.state,this.id),coins:purse(this.id)}),'prop'),
      insert:[1.423,2.298,4.706,0,1.096,0,42],detail:[2.604,-.078,.648,.101],
      choices:[
        {label:tr('look'),reply:[]},
        {label:tr('face'),reply:[],onChoose:()=>{again=true}},
        {label:tr('recall'),reply:[],onChoose:()=>{reread=true}},
      ],
    }],()=>{
      if(again)this.g.fight.invite(true)
      else if(reread)this.recall()
    })
  }
  private recall(done?:()=>void){
    this.g.director.stage=new Recollection(this,this.ch.keepsake)
    this.talk('sealAfter',this.ch.outro,done)
  }
  won(){
    if(this.complete||!this.defeated||this.g.fight.boss)return
    this.refresh()
    this.g.effects.clear()
    this.g.audio.play('quest')
    this.recall(()=>{
      this.story.finish?.()
      this.reward('chapter'+this.id,90,tr('chapterDone',{n:this.id+1,title:this.ch.title}))
      this.g.party.gain(3)
      this.g.party.gain(3,this.state.lead)
      this.g.audio.play('win')
      this.update()
    })
  }
  tap(role:Role,partner:boolean){return this.story.useSkill?.(role,partner)??false}
  step(dt:number){this.story.step?.(dt)}
  event(action:MotionEvent|Blow){this.story.event?.(action)}
  refresh(){
    if(!this.story)return
    for(const {role,poi} of this.actors){
      poi.root.visible=!this.joined(role)||!this.g.party.has(role)||this.g.director.focus===poi.root
    }
    this.story.refresh?.()
    const task=this.story.objective()
    const battle=!this.g.fight.boss&&!this.complete&&!this.defeated&&!task
    this.pulse.visible=battle||this.canReplay&&!this.g.fight.boss
    this.get('seal').label=this.canReplay?tr('trial'):tr('wake')
    this.get('sealAfter').root.visible=this.defeated&&!this.complete
    const goal=(label:string,id?:string,invite?:Role)=>{
      this.objective={label,point:id?this.get(id):undefined,invite:invite&&this.state.party.includes(invite)&&!this.travelling(invite)?invite:undefined}
    }
    if(this.complete){
      const coda=this.story.coda?.()
      if(coda)goal(...coda)
      else if(ready(this.next))goal(tr('goNext',{place:regions[this.next]}),'next')
      else goal(tr('wander'))
    }else if(this.defeated)goal(tr('altar'),'sealAfter')
    else if(task)goal(...task)
    else if(this.g.fight.canBegin())goal(tr('guardian',{site:this.bossName}),'seal')
    else goal(tr('guards',{site:this.bossName}),'seal')
    this.lastActive='@refresh'
  }
  journal(){
    const roles=chapters[this.id]
    return `<div id="questNotes">
      <div class="record"><h3>${tr('chapter',{n:this.id+1,title:this.ch.title})}</h3><p>${this.complete?tr('done'):''}${this.objective.label}</p></div>
      ${travelSlip(this.state)}
      <div class="record"><h3>${tr('family')}</h3><p>${roles.map(k=>(this.joined(k)?'● ':'○ ')+names[k]).join('　')}</p></div>
      ${this.canReplay?`<div class="record"><h3>${tr('trial')}　·　${this.bossName}</h3><p>${tr('echoGuide')}${bestTimes(this.state,this.id)}</p></div>`:''}
      ${this.canReplay?`<div class="record"><h3>${tr('keepsake')}　·　${this.ch.keepsake.title}</h3><p>${tr('rewatch',{site:this.bossName})}</p></div>`:''}
      ${this.story.record?.()??''}
      ${gardenNotes(this.state)}
      ${this.region.secrets.map(([,,name],i)=>{
        const open=this.state.found.includes('memory'+this.id+'/'+i)
        return `<div class="record"><h3>${open?name:tr('unopened')}</h3><p>${open?this.ch.memories[i]:name}</p></div>`
      }).join('')}
      ${this.book.has('rescued0')&&!this.book.has('post')?`<div class="record"><h3>${tr('mail')}</h3><p>${tr('mailGuide')}</p></div>`:''}
    </div>`
  }
  animate(t:number,dt:number){
    this.root.visible=this.g.ui.mode!=='title'
    if(!this.root.visible)return
    this.bell.position.y=.83+.116*Math.sin(t*2.66)
    this.pulse.visible=this.get('seal').enabled()&&!this.g.fight.boss&&!(this.g.director.stage instanceof Recollection)
    if(this.chime){
      const offer=this.g.director.focus===this.pulse
      this.chime.root.visible=offer
      this.bell.visible=!offer
      if(offer)this.chime.update(this.state.settings.reduced?0:t,record(this.state,this.id)>0)
    }
    for(const p of this.animation)if(p.root.visible)p.update?.(t)
    this.people(t,dt)
    this.story.animate?.(t,dt)
    if(this.g.fight.boss)el('waypoint').hidden=true
  }
}
