import { t } from '../i18n/battle.ts'
import { live } from '../i18n/core.ts'
import * as T from 'three'
import { Refrain } from './refrain.ts'
import { Warning } from '../art/battle.ts'
import type { EnemyKind } from '../art/contracts.ts'
import { enemyArt, bossNames } from '../art/enemies.ts'
import { dropShadow } from '../art/mesh.ts'
import { clamp, decay, distance, heading, mix, smooth, turn, type XZ } from '../engine/math.ts'
import { inside, evadeWindow, attacks, guardFor, hpFor, nextPattern, type Pattern, type Zone } from './attacks.ts'
import type { Combat } from './combat.ts'

export type EnemyState='idle'|'chase'|'wind'|'strike'|'recover'|'exposed'|'rage'|'dead'
const labels=live(()=>({scout:t('scout'),brute:t('brute'),caster:t('caster'),boss:''}))

export class Enemy {
  state:EnemyState='idle'
  actor
  readonly core?:T.Object3D
  root=new T.Group()
  shadow=dropShadow()
  home:T.Vector3
  warning=new Warning()
  refrain?:Refrain
  health:number
  max:number
  guard=0
  phase=1
  hurt=0
  delay=0
  duration=0
  speed=0
  order=0
  attack:Pattern='bite'
  zone:Zone={origin:new T.Vector3(),strike:attacks.bite,yaw:0}
  private push=new T.Vector3()
  private hit=false
  private missedBite=false
  private age=0
  private ready=0
  private target=new T.Vector3()
  private frameTimer=0
  slow=0
  poison=0
  private venomTime=0
  constructor(readonly fight:Combat,readonly kind:EnemyKind,readonly id:string,at:XZ) {
    const {world,saveData}=fight.game
    const region=world.land.id
    this.home=new T.Vector3(at.x,world.land.floor(at.x,at.z),at.z)
    if(region&&this.boss&&fight.trial)this.refrain=new Refrain(this)
    this.health=this.max=hpFor(kind,region,saveData.run)
    this.actor=enemyArt(kind,region)
    this.core=this.actor.root.getObjectByName('core')
    this.position.copy(this.home)
    this.root.add(this.actor.root,this.warning.mesh,this.shadow)
    this.shadow.scale.setScalar(this.boss?2.71:1.11)
    this.guard=this.maxGuard
    this.ready=this.boss?.82:.45
    this.actor.root.rotation.y=heading(this.home,fight.game.motor.position)
    this.updateHeight()
  }
  get name(){return this.boss?bossNames[this.fight.game.world.land.id]:labels[this.kind]}
  get position(){return this.actor.root.position}
  get maxGuard(){return guardFor(this.kind,this.phase)}
  get boss(){return this.kind==='boss'}
  get alive(){return this.state!=='dead'}
  get radius(){return this.boss?1.86:this.kind==='brute'?1.01:.66}
  get top(){return this.boss?4.84:this.kind==='brute'?2.67:2.08}
  get yaw(){return this.actor.root.rotation.y}
  set yaw(angle:number){this.actor.root.rotation.y=angle}
  get part(){return this.duration>0?clamp(1-this.delay/this.duration):0}
  private get diverted(){return this.fight.lure&&distance(this.target,this.fight.lure)<.5}
  get wind(){return this.state==='wind'&&!this.hit&&!this.diverted?this.zone:undefined}
  get aggro(){return this.state!=='idle'&&this.alive}
  private transition(state:EnemyState,duration=0){
    if(state==='rage'||state==='dead'||state==='idle'||state==='exposed')this.refrain?.clear()
    this.state=state;this.duration=this.delay=duration
    this.warning.mesh.visible=false
    this.speed=0
  }
  reset() {
    this.transition('idle');this.guard=this.maxGuard;this.health=this.max
    this.position.copy(this.home);this.push.setScalar(0)
    this.phase=1;this.slow=this.poison=this.hurt=0
    this.ready=.9
  }
  private updateHeight(){
    const land=this.fight.game.world.land
    this.position.y=land.floor(this.position.x,this.position.z)
    this.shadow.position.set(this.position.x,Math.max(this.position.y,land.water)+.048,this.position.z)
  }
  private walk(angle:number,speed:number,dt:number){
    this.speed=speed
    this.position.x+=Math.sin(angle)*dt*speed;this.position.z+=Math.cos(angle)*dt*speed
  }
  private windup(attack:Pattern,target:T.Vector3){
    const {game}=this.fight
    this.hit=this.missedBite=false
    this.attack=attack
    const spec=attacks[attack]
    this.yaw=heading(this.position,target)
    this.target.copy(target)
    const center=attack==='seal'||attack==='echo'?target:this.position
    this.zone={origin:center.clone(),yaw:this.yaw,strike:spec}
    this.transition('wind',spec.wind*(this.phase===2?.83:1))
    this.warning.draw(this.zone,game.world.land)
    const cue=spec.shape==='cone'?'windArc':spec.shape==='lane'?'windLine':'windWell'
    this.fight.soundAt(cue,this.position,(this.boss?1:.81)*(cue==='windLine'?.88:.97),this.phase===2?1.07:.96)
  }
  /** A clean roll starts inside the danger zone, just before the blow. */
  testDodge(p:XZ,height:number) {
    const f=this.fight
    if(this.refrain?.dodge(p,height))return true
    if(this.wind&&this.delay<evadeWindow&&inside(this.zone,p,height)){
      this.hit=true
      this.missedBite=this.attack==='bite'
      this.warning.mesh.visible=false
      f.perfect()
      return true
    }
    return false
  }
  interrupt(duration:number) {
    if(this.alive&&this.state!=='rage'){
      this.transition('exposed',duration)
      this.guard=0
    }
  }
  damage(power:number,guard:number,angle:number,force:number,finisher=false) {
    if(!this.alive||this.state==='rage')return 0
    const f=this.fight
    const vulnerable=this.state==='exposed'
    const n=Math.max(1,Math.round(power*(vulnerable&&!finisher?1.26:1)))
    const threshold=this.boss?Math.ceil(this.max*.5):0
    const previous=this.health
    this.health=Math.max(this.phase===1?threshold:0,this.health-n)
    this.hurt=.142
    this.push.set(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(force*(this.boss?.145:1))
    if(this.health<=0){
      this.transition('dead',.83)
      f.vanquished(this)
    }else if(this.boss&&this.phase===1&&this.health<=threshold){
      this.phase=2;this.guard=this.maxGuard
      this.transition('rage',1.31)
      f.game.effects.burst('bell',this.position,this.yaw,2.7)
      f.game.audio.play('roar');f.signal(t('secondForm'),1.73)
      f.game.camera.shake=.12
    }else if(vulnerable){
      if(finisher){
        this.guard=this.maxGuard
        this.transition('recover',.73)
      }
    }else {
      this.guard=Math.max(0,this.guard-guard)
      if(!this.guard) {
        this.interrupt(this.boss?2.24:1.59)
        f.soundAt('break',this.position)
        f.signal(t('guardBreak'),1.68)
      }else if(this.state==='idle')this.transition('chase')
    }
    return previous-this.health
  }
  private release() {
    const {game:g}=this.fight,s=this.zone.strike
    this.transition('strike',s.active)
    this.refrain?.start(this.target)
    const point=this.zone.origin
    const location=new T.Vector3(point.x,g.world.land.floor(point.x,point.z),point.z)
    const fx=this.attack==='bolt'?'shock':this.attack==='seal'||this.attack==='echo'?'fire':
      s.shape==='cone'?'slash':this.attack==='nova'?'bell':this.attack==='charge'?'dodge':'slam'
    g.effects.burst(fx,location,this.yaw,Math.min(3.61,s.radius*.45),0xff7554)
    this.fight.soundAt(this.boss?'heavy':'punch',location,1,.89)
    if(this.boss&&s.air)g.camera.shake=.063
  }
  tick(dt:number) {
    const f=this.fight,g=f.game
    const p=f.lure??g.motor.position
    if(this.alive && this.poison>0){
      this.poison-=dt;this.venomTime-=dt
      if(this.venomTime<=0){
        this.venomTime=.56
        const n=this.damage(5,2,0,0)
        f.float(this.position,''+n,'nature')
      }
    }
    this.slow=Math.max(0,this.slow-dt)
    this.hurt=Math.max(0,this.hurt-dt)
    if(this.slow>0)dt*=.45
    // Freeze only the stagger that accepted a finisher. Other opponents
    // still run their clocks. A cancelled move releases it immediately.
    const held=this.state==='exposed'&&f.holding(this)
    if(!held)this.delay=Math.max(0,this.delay-dt)
    if(!this.alive){
      if(!this.delay)this.root.visible=false
      return
    }
    this.refrain?.step(dt)
    this.age+=dt
    const dist=distance(this.position,p)
    const toward=heading(this.position,p)
    if(this.state==='idle'&&(this.boss||dist<8.35))this.transition('chase')
    if(!this.boss&&dist>15.7&&this.state!=='idle')this.transition('idle')
    if(this.push.lengthSq()>.01){
      if(!held)this.position.addScaledVector(this.push,dt)
      this.push.multiplyScalar(Math.exp(-dt*7.2))
    }
    switch(this.state){
      case 'idle':{
        const a=this.age*.37+this.home.x
        this.target.copy(this.home)
        this.target.x+=Math.sin(a)*1.19;this.target.z+=Math.cos(a*1.3)*1.08
        const yaw=heading(this.position,this.target)
        this.yaw=turn(this.yaw,yaw,decay(4,dt))
        this.walk(yaw,Math.min(distance(this.position,this.target)*1.6,1.52),dt)
        break
      }
      case 'chase':{
        this.ready-=dt
        this.yaw=turn(this.yaw,toward,decay(8.45,dt))
        const kind=nextPattern(this.kind,g.world.land.id,this.phase,this.order,dist)
        const move=attacks[kind]
        if(dist<move.range&&this.ready<=0&&!this.refrain?.pending&&f.mayStrike(this)){
          this.order++;this.windup(kind,p)
        }else {
          const back=!this.boss&&this.kind==='caster'&&dist<4
          const speed=this.boss?(this.phase===1?2.87:3.92):this.kind==='scout'?3.56:2.17
          if(dist>move.range*.83||back)this.walk(toward+(back?Math.PI:0),speed,dt)
          else this.speed=0
        }
        break
      }
      case 'wind':
        this.warning.update(this.part)
        if(this.delay<=0)this.release()
        break
      case 'strike':{
        const s=this.zone.strike
        if(this.attack==='charge'){
          this.walk(this.yaw,s.depth/s.active,dt)
          if(!this.hit&&distance(this.position,g.motor.position)<s.radius+.46&&f.altitude<2.17&&
            inside(this.zone,g.motor.position,f.altitude)){
            this.hit=true;this.harm()
          }
        }else if(!this.hit&&this.part>=.093){
          this.hit=true
          const m=g.motor,height=f.altitude
          if(inside(this.zone,m.position,height))this.harm()
          else if(!this.diverted){
            this.missedBite=this.attack==='bite'
            if((this.attack==='crush'||this.attack==='quake')&&height<1.35&&!m.grounded&&!m.roll&&inside(this.zone,m.position,0))
              g.awards.earn('fight-floor')
            if(s.shape==='cone'&&m.grounded&&distance(this.zone.origin,m.position)<this.radius+1.6&&
              Math.cos(heading(this.zone.origin,m.position)-this.zone.yaw)<0)
              g.awards.earn('fight-behind')
          }
        }
        if(!this.delay){
          this.transition('recover',s.recovery*(this.phase===2?.74:1))
          // The snap finishes on time. A beat later the scout realises
          // what it bit. Even a jab will now break the remaining guard.
          if(this.kind==='scout'&&this.missedBite&&this.guard>1){
            this.guard=1
            this.hurt=.142
            f.float(this.position,t('bitTongue'),'hurt',this.top+.55)
          }
        }
        break
      }
      case 'exposed':case 'rage':case 'recover':
        if(this.delay<=0){
          if(this.state==='exposed')this.guard=this.maxGuard
          this.ready=.14;this.transition('chase')
        }
        break
    }
    f.steer(this)
    this.updateHeight()
  }
  private harm(){
    if(this.diverted)return
    const power=Math.ceil(this.zone.strike.power*(this.phase===2?1.09:1))
    this.fight.hurt(this,power)
  }
  animate(dt:number) {
    if(!this.root.visible)return
    this.frameTimer+=dt
    const d=distance(this.position,this.fight.game.motor.position)
    this.actor.root.visible=this.shadow.visible=d<(this.boss?52:34)
    if(!this.actor.root.visible||(d>18&&this.frameTimer<.083))return
    this.actor.animate(this.frameTimer,{
      speed:this.speed,windup:this.state==='wind'?this.part:this.state==='rage'?Math.sin(Math.PI*this.part):0,
      attack:this.state==='strike'?this.part:0,hit:clamp(this.hurt/.142),phase:this.phase,
      stagger:this.state==='exposed',death:this.alive?0:this.part,
      contact:this.fight.finishTarget===this?this.fight.pose.contact:undefined,
    })
    this.frameTimer=0
  }
}
