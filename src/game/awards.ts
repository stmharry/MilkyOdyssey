import { t } from '../i18n/honours.ts'
import { river,bank } from '../world/valley.ts'
import { TAU } from '../engine/math.ts'
import { FamilyAwards } from './awards/family.ts'
import { recorded,stamps } from './awards/catalog.ts'
import type { Adventure } from './adventure.ts'
import type { MotionEvent } from '../engine/physics.ts'

/** Track attempts only while their physical context is intact. The journal
 * owns permanent stamps. Keeping them in found also preserves discovery
 * order in exports, copied journeys and the album's recent tab. */
export class Achievements {
  private family=new FamilyAwards()
  private pending:string[]=[]
  private bridge=0
  private spin=0
  private yaw=0
  private maps=0
  private mapX=0
  private mapZ=0
  private jumping=false
  private jumpX=0
  private jumpZ=0
  private far=false
  private rinse=0
  private second=false
  private tookOff=''
  private notes=''
  private known=false
  private queuing=false
  private quiet=0
  private since=0

  constructor(private g:Adventure){}
  reset(){
    this.family.reset()
    this.maps=this.bridge=this.spin=this.rinse=0
    this.jumping=this.second=this.far=false
    this.close()
  }
  close(){
    this.tookOff=this.notes=''
  }
  private stamp(id:string,announce:boolean){
    if(!stamps.has(id)||!this.g.book.find('award/'+id))return false
    if(announce){
      this.pending.push(id)
      this.since=0
    }
    return true
  }
  // Run at the normal save points, including the first entry to an old
  // journey. Never write or trigger a backlog of notices on idle launch.
  reconcile(){
    const s=this.g.saveData
    if(!s.started)return
    recorded(s,id=>this.stamp(id,this.known||id==='home-again'&&s.seconds===0))
    this.known=true
  }
  earn(id:string){
    if(!this.stamp(id,true))return false
    // A collision can trigger in the middle of simulation. Finish stepping
    // and committing any related journal entries before making a snapshot.
    if(!this.queuing){
      this.queuing=true
      queueMicrotask(()=>{
        this.queuing=false
        this.g.save()
      })
    }
    return true
  }
  private grant=(id:string)=>this.earn(id)
  private moved(){
    const p=this.g.motor.position
    return Math.hypot(p.x-this.mapX,p.z-this.mapZ)>.12
  }
  pause(map:boolean){
    const {motor:m}=this.g
    if(map){
      if(!this.maps||this.moved()){
        this.maps=0
        this.mapX=m.position.x;this.mapZ=m.position.z
      }
      if(++this.maps===3)this.earn('play-map')
      if(m.diving&&m.position.y<this.g.world.land.water-.45)this.earn('play-float')
    }else if(!m.grounded&&!m.diving&&m.velocity.y<-.7)this.earn('play-gravity')
  }
  wear(id:string,on:boolean){
    if(on&&this.tookOff===id)this.earn('play-repeat')
    this.tookOff=on?'':id
  }
  ring(i:number){
    this.notes=(this.notes+i).slice(-7)
    if(this.notes.endsWith(String(i).repeat(3)))this.earn('play-dinner')
    if(this.notes==='6543210')this.earn('play-reverse')
  }
  motion(e:MotionEvent,landed:boolean){
    const m=this.g.motor
    if(e==='boundary')this.earn('field-edge')
    if(e==='jump'&&!this.jumping){
      this.jumping=true;this.far=false
      this.second=this.rinse>0&&m.wet
      this.jumpX=m.position.x;this.jumpZ=m.position.z
    }
    if(landed){
      if(this.jumping){
        if(this.second&&m.wet)this.earn('field-rinse')
        if(this.far&&this.radius()<.66)this.earn('field-return')
      }
      this.rinse=m.wet&&this.jumping?1.2:0
      this.jumping=this.second=false
    }
  }
  private radius(){
    const p=this.g.motor.position
    return Math.hypot(p.x-this.jumpX,p.z-this.jumpZ)
  }
  tick(dt:number){
    const g=this.g,m=g.motor,p=m.position
    if(this.maps&&this.moved())this.maps=0
    this.rinse=Math.max(0,this.rinse-dt)
    if(this.jumping){
      if(m.grounded||m.diving)this.jumping=false
      else if(!this.far&&this.radius()>=2)this.far=true
    }
    if(!g.here){
      // A crossing needs both shores, in the water beside the deck.
      if(Math.abs(p.x)>6.4||Math.abs(p.x)<2.08||!m.grounded)this.bridge=0
      else if(bank(p.x,p.z)>.65){
        const side=Math.sign(p.z-river(p.x))
        if(side*3===-this.bridge)this.earn('field-bridge')
        this.bridge=side
      }else if(m.wet&&Math.abs(this.bridge)===1)this.bridge*=3
      const current=g.camera.yaw,delta=current-this.yaw
      if(Math.abs(p.x)<1.8&&Math.abs(p.z-3)<1.8&&m.grounded&&m.speed<.1){
        this.spin+=Math.atan2(Math.sin(delta),Math.cos(delta))
        if(Math.abs(this.spin)>=TAU-.04){this.earn('field-turn');this.spin=0}
      }else this.spin=0
      this.yaw=current
    }
    this.family.tick(g,dt,this.grant)
  }
  // One quiet space in the HUD. Let urgent prompts, dialogue and pickup
  // notices go first, and fold simultaneous discoveries into one message.
  present(dt:number){
    this.quiet=Math.max(0,this.quiet-dt)
    if(!this.pending.length||this.quiet)return
    const {ui,travel}=this.g
    if((ui.mode!=='playing'&&ui.mode!=='title')||ui.page||travel.busy)return
    this.since+=dt
    if(this.since<.26||!document.getElementById('toast')!.hidden)return
    const more=this.pending.length-1
    const name=stamps.get(this.pending[0])!.title
    if(ui.mode==='title'&&this.pending[0]!=='play-before')return
    if(ui.mode==='playing'&&document.getElementById('signal')?.hidden===false)return
    this.pending.length=0
    ui.toast(more?t('more',{name,count:more}):t('notice',{name}),2240,ui.mode==='playing')
    this.quiet=3.8
  }
}
