import {t as tr} from '../i18n/quests.ts'
import * as T from 'three'
import { postBird } from '../art/postbird.ts'
import { viewPost } from '../art/viewpost.ts'
import { viewSites } from './viewsites.ts'
import { marked } from '../photo/marks.ts'
import { dropShadow } from '../art/mesh.ts'
import type { Blow } from './attacks.ts'
import type { MotionEvent } from '../engine/physics.ts'
import type { Actor } from '../art/contracts.ts'
import type { Sites } from '../art/sites.ts'
import { distance, heading, turn, decay, type XZ } from '../engine/math.ts'
import { el } from '../ui/shell.ts'
import { icon } from '../ui/icons.ts'
import type { Adventure } from './adventure.ts'
import type { Line } from './director.ts'

export type Label=string|(()=>string)
export type PointOfInterest={
  id:string
  label:string
  root:T.Object3D
  actor?:Actor
  height:number
  radius:number
  use:()=>void
  enabled:()=>boolean
}
export interface Objective { label:string; point?:PointOfInterest; invite?:import('./roster.ts').Role }

export abstract class Locality {
  root=new T.Group()
  abstract refresh():void
  abstract journal():string
  abstract animate(t:number,dt:number):void
  protected ground:Adventure['world']['land']
  fetch?:import('./fetch.ts').Fetch
  view?:Sites
  egg?:Actor
  watcher?:Actor
  points:PointOfInterest[]=[]
  active?:PointOfInterest
  objective:Objective={label:''}
  protected book
  protected lastActive=''
  private frameAt=-1
  private marker=new T.Vector3()
  protected local:{point:PointOfInterest;animate?:(dt:number)=>void}[]=[]
  constructor(protected game:Adventure){
    this.book=game.book;this.ground=game.world.land
    this.setupMarker()
    el('interact').hidden=true
  }
  placeCamera(){
    const g=this.game,i=this.ground.id,site=viewSites[i],stand=viewPost(i)
    const point=this.point('tripod',()=>tr('postOffice'),stand.root,site.x,site.z,()=>g.photo.open(true),1.34,2.52)
    const courier=postBird()
    stand.root.add(courier.root)
    const [x,,z]=site.target
    stand.root.rotation.y=Math.atan2(x-site.x,z-site.z)
    point.enabled=()=>i!==0||g.book.has('met')
    stand.root.visible=point.enabled()
    this.local.push({point,animate:()=>{
      stand.root.visible=point.enabled()&&stand.root.position.distanceToSquared(g.display.camera.position)<55*55
      if(!stand.root.visible)return
      const complete=marked(g.saveData,i)
      stand.update(g.elapsed,complete)
      courier.update(g.elapsed,complete?0:distance(g.motor.position,stand.root.position),
        heading(stand.root.position,g.display.camera.position)-stand.root.rotation.y)
    }})
  }
  arrive(){}
  step(_dt:number){}
  tap(_role:import('./roster.ts').Role,_partner:boolean){return false}
  get battleLines():Line[]{return []}
  won(){}
  event(_action:MotionEvent|Blow){}
  get exploration(){return ''}
  interact(){this.active?.use()}
  protected point(id:string,label:Label,root:T.Object3D,x:number,z:number,use:()=>void,height=1.48,radius=2.73) {
    const point:PointOfInterest={
      id,root,use,height,radius,enabled:()=>true,
      get label():string{return typeof label==='function'?label():label},
      set label(next:Label){label=next},
    }
    root.position.set(x,this.ground.floor(x,z),z)
    this.root.add(root);this.points.push(point)
    if(id!=='gate'&&!id.startsWith('town')&&id!=='gear'&&id!=='learn')this.game.camera.lookPast(root,height,.59,id.startsWith('home/'))
    return point
  }
  protected guest(id:string,label:Label,actor:Actor,x:number,z:number,use:()=>void,height=1.3) {
    const point=this.point(id,label,actor.root,x,z,use,height,3.16)
    point.actor=actor
    const shadow=dropShadow()
    shadow.position.y=.025
    shadow.scale.setScalar(.81)
    actor.root.add(shadow)
    this.local.push({point})
    return point
  }
  get(id:string) {return this.points.find(p=>p.id===id)!}
  protected talk(id:string,lines:Line[],done?:()=>void){
    const point=this.get(id)
    this.game.director.begin(point.root,lines,()=>{
      done?.()
      this.refresh()
    },point.height)
  }
  protected reward(id:string,coins:number,text:string){
    if(this.book.has(id))return
    this.book.mark(id);this.book.data.coins+=coins
    const g=this.game
    g.effects.burst('quest',g.motor.position.clone().add(new T.Vector3(0,1.25,0)))
    g.audio.play('quest');g.ui.toast(tr('prize',{item:text,count:coins}))
    this.refresh();g.status();g.save()
  }
  near(pos:XZ) {
    let range=Infinity
    this.active=undefined
    for(const p of this.points){
      if(this.fetch?.active&&p!==this.fetch.site)continue
      if(!p.enabled()||!p.root.visible||Math.abs(p.root.position.y-this.game.motor.position.y)>3.1)continue
      const d=distance(pos,p.root.position)
      if(d<p.radius&&d<range){range=d;this.active=p}
    }
    const key=this.active?.id??''
    if(this.lastActive!==key||key&&el('interact').hidden){
      this.lastActive=key
      const elmt=el('interact')
      elmt.hidden=!key
      elmt.innerHTML=this.active?`<button type="button" data-do="interact"><b class="keycap">${this.game.input.labels?.interact??'E'}</b>${icon('interact')} ${this.active.label}</button>`:''
    }
  }
  private setupMarker() {
    el('markers').innerHTML='<div id="waypoint" hidden></div>'
  }
  guide(t:number){
    const p=this.objective.point,marker=el('waypoint'),scent=this.game.party.trace
    const at=scent?.position??p?.root.position
    if(!at||(!scent&&!this.book.data.settings.guides)||(scent?scent.id===this.active?.id:p===this.active)){
      if(!marker.hidden)marker.hidden=true
      return
    }
    const entering=marker.hidden
    if(entering)marker.hidden=false
    const {camera}=this.game.display
    const d=distance(at,this.game.motor.position)
    this.marker.copy(at);this.marker.y+=(scent?.94:p!.height)+1.17+Math.sin(t*2.8)*.069
    camera.updateMatrixWorld()
    this.marker.project(camera)
    const off=Math.abs(this.marker.x)>.855||Math.abs(this.marker.y)>.78||this.marker.z>1||
      (Math.abs(this.marker.x)<.196/camera.aspect&&this.marker.y<.048)
    let x=50+this.marker.x*50,y=50-this.marker.y*50,theta=0
    if(off){
      const a=heading(this.game.motor.position,at)-this.game.camera.yaw
      theta=Math.atan2(Math.sin(a),-Math.cos(a))
      const right=Math.sin(theta)>.001
      x=right?90.5:9.5
      y=45-Math.cos(theta)*10
    }
    // Translate within the actual HUD, which can be shorter than the window.
    // Keep the label and its icon in one layer as the camera pans.
    marker.style.setProperty('--x',x+'cqw')
    marker.style.setProperty('--y',y+'cqh')
    const changed=marker.classList.contains('edge')!==off
    if(entering||this.frameAt<t||changed||marker.classList.contains('scent')!==!!scent){
      marker.classList.toggle('scent',!!scent)
      this.frameAt=t+.128
      marker.classList.toggle('edge',off)
      if(changed||!marker.firstElementChild)marker.innerHTML='<span class="mark"></span>'+icon(off?'arrow':'diamond',!off)
      const label=Math.ceil(d)+' m'
      if(marker.firstElementChild!.textContent!==label)marker.firstElementChild!.textContent=label
    }
    if(off)marker.querySelector('svg')!.style.transform=`rotate(${theta-Math.PI/2}rad)`
  }
  protected people(t:number,dt:number){
    const g=this.game,player=g.motor.position,scene=g.director.current
    for(const {point,animate}of this.local){
      animate?.(dt)
      if(point.actor&&point.root.visible){
        const d=distance(point.root.position,player)
        const focus=g.director.focus===point.root,role=focus?scene?.actor:undefined
        const face=role==='fish'||role==='veil'||role==='cat'||role==='rabbit'||role==='rooster'||role==='mouse'
        if(face){
          // Keep the attention on the visitor, with both eyes visible
          // over the near shoulder. Open the profile on the wide reverse.
          const from=heading(point.root.position,player)
          const to=heading(point.root.position,g.display.camera.position)
          const angle=scene?.shot==='far'?.078:role==='fish'?.661:role==='rooster'?.513:.404
          point.root.rotation.y=turn(from,to,angle)
        }else if(d<8)point.root.rotation.y=turn(point.root.rotation.y,heading(point.root.position,player),decay(5,dt))
        const near=8+g.display.quality*3.8
        point.actor.detail?.(!focus&&point.root.position.distanceToSquared(g.display.camera.position)>near*near)
        point.actor.animate(dt,{mouth:focus&&scene?.actor!=='frog'?g.director.mouth:0})
        point.actor.conform?.(dt,g.physics)
      }
    }
    this.guide(t)
  }
}
