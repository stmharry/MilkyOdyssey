import { t } from '../i18n/battle.ts'
import { live } from '../i18n/core.ts'
import * as T from 'three'
import { crate } from '../art/battle.ts'
import type { EnemyKind } from '../art/contracts.ts'
import type { Pose } from '../art/hero.ts'
import { disposeTree } from '../art/mesh.ts'
import { clamp, distance, heading, smooth, turn, type XZ } from '../engine/math.ts'
import type { Cue } from '../engine/audio.ts'
import { FightHUD } from '../ui/fight.ts'
import type { Adventure } from './adventure.ts'
import { blows, bossSpace, chain, chargeReady, chargeFull, targetScore, type Blow } from './attacks.ts'
import { active, reward } from './economy.ts'
import { stopName } from './travel.ts'
import { counsels } from './refrain.ts'
import { Incoming } from './incoming.ts'
import { Trial } from './trial.ts'
import { Enemy } from './enemy.ts'
import { closeStep, drive, framing, opening, plant, strikePoint, windBack } from './finisher.ts'
import { prose } from './director.ts'
import { el, option } from '../ui/shell.ts'

export interface Arena {
  center:XZ
  radius:number
  foes:[EnemyKind,number,number][]
  crates:[number,number][]
}
export const meadowArena:Arena={
  center:{x:-17,z:-29},radius:10,
  foes:[['scout',-12,-22.8],['brute',-20.4,-26.4],['caster',-23.5,-21.1],['scout',20.24,-13.7],['scout',21.2,13.7]],
  crates:[[5.52,18.384],[-7.54,15.46],[-7.84,-10.38],[8.15,-5.65],[-16.45,-18.41],[9.03,-24.8],[14,20.8]],
}

const victoryLines=live(()=>[
  t('bellStops'),t('nightShift'),t('shadowYields'),t('stillFloating'),
  t('postcard'),t('yawn'),t('clockOut'),
])

export class Combat {
  root=new T.Group()
  foes:Enemy[]=[]
  crates:{model:T.Mesh;id:string}[]=[]
  boss?:Enemy
  lock?:Enemy
  lure?:T.Vector3
  hud:FightHUD
  health=100
  shield=0
  trial?:Trial
  get armor(){
    const s=this.game.saveData
    const shell=s.gear[1]==='shell'?.86:1
    const guard=active(s,1,2)&&this.health<this.maxHP*.5?.75:1
    return 1-shell*guard
  }
  readonly incoming=new Incoming()
  danger=0
  skillTime=0
  tutorial=14
  charge=0
  hits=0
  comboTimer=0
  red=0
  slowTime=0
  timeLock=0
  stopped=0
  flinch=0
  immune=0
  pose:Pose={}
  active?:Blow
  private progress=0
  private index=0
  private comboWindow=0
  private queued=0
  private used=false
  private wasHeld=false
  private heavy=false
  private skillBuffer=0
  private aim=0
  private power=1
  private counter=0
  private returnSpot?:{at:T.Vector3;until:number;left:boolean}
  private wind=false
  private finisher?:Enemy
  private mark=new T.Vector3()
  private punchTarget?:Enemy
  private knuckles=new T.Vector3()
  private release=0
  private breakWindow=0
  private jumpWindow=0
  private interruption=0
  private aimedYaw?:number
  get music(){
    const g=this.game
    if(this.boss?.alive)return this.boss.phase>1?'fury':'boss'
    if(this.danger>0)return 'battle'
    if(!g.here&&g.book.has('r6/meal'))return g.book.has('nightfall')?'night':'home'
    return 'explore'
  }
  private defeated=false
  private winAt=0
  private pulse=new T.Vector3()
  private x0=new T.Vector3()
  constructor(readonly game:Adventure, public arena:Arena=meadowArena){
    this.hud=new FightHUD(this)
    this.game.display.scene.add(this.root)
    this.load()
  }
  load(){
    const g=this.game,l=g.world.land
    for(const [i,[kind,x,z]] of this.arena.foes.entries()){
      const key=`monster${l.id}/${i}`
      if(!g.saveData.found.includes(key))this.spawn(kind,key,{x,z})
    }
    for(const [i,[x,z]] of this.arena.crates.entries()){
      const id=`crate${l.id}/${i}`
      if(g.saveData.found.includes(id))continue
      const model=crate()
      model.position.set(x,l.floor(x,z),z);model.rotation.y=i*.71
      this.root.add(model);this.crates.push({id,model})
      g.camera.lookPast(model,1.058,.72)
    }
    this.health=this.maxHP
  }
  get maxHP(){return 100+this.game.saveData.skills[1]*10}
  get altitude(){const p=this.game.motor.position;return p.y-this.game.world.land.floor(p.x,p.z)}
  get canFinish(){return this.active!=='finish'&&this.finisher?.state==='exposed'&&this.game.motor.grounded}
  holding(foe:Enemy){return this.active==='finish'&&this.finisher===foe&&!this.used}
  get finishTarget(){return this.active==='finish'?this.finisher:undefined}
  get finishWeight(){return this.active==='finish'?framing(this.progress):0}
  get activeFight(){return !!this.boss?.alive||this.danger>0}
  get damageMultiplier(){
    const s=this.game.saveData
    return (1+s.skills[0]*.08)*(active(s,0,2)?1+.04*Math.min(6,this.hits):1)
  }
  get cooldownScale(){return 1-this.game.saveData.skills[2]*.06}
  get supportScale(){return active(this.game.saveData,2,2)?.85:1}
  reach(kind:Blow){
    return blows[kind].reach+(this.game.saveData.gear[0]==='reed'&&kind!=='skill'&&kind!=='air'?1.1:0)
  }
  force(kind:Blow){
    const s=this.game.saveData
    const heavy=kind==='heavy'||kind==='rise'||kind==='air'
    return blows[kind].poise*(s.gear[0]==='ladle'?1.32:1)*(heavy&&active(s,0,1)?1.35:1)
  }
  spawn(kind:EnemyKind,id:string,at:XZ){
    const foe=new Enemy(this,kind,id,at)
    this.foes.push(foe);this.root.add(foe.root)
    this.game.camera.lookPast(foe.actor.root,foe.top,foe.radius,false,true)
    return foe
  }
  signal(text:string,seconds=1.6){this.hud.message(text,seconds)}
  float(p:T.Vector3,text:string,kind='',height=1.7){this.hud.float(p,text,kind,height)}
  soundAt(cue:Cue,source:T.Vector3,gain=1,pitch=1){
    const g=this.game
    const d=distance(g.motor.position,source)
    const a=heading(g.motor.position,source)-g.camera.yaw
    g.audio.play(cue,Math.sin(a)*.83,gain*(1-.86*smooth(2,17,d)),pitch)
  }
  canBegin(){
    return !this.boss&&!this.foes.some(foe=>!foe.boss&&foe.alive&&distance(foe.home,this.arena.center)<this.arena.radius+1)
  }
  invite(again=false){
    const g=this.game
    if(this.boss)return
    if(!this.canBegin()){
      this.signal(g.here?t('sealGuards'):t('meadowGuards'),2.2)
      const next=this.foes.filter(e=>e.alive&&distance(e.home,this.arena.center)<this.arena.radius+1)
        .sort((a,b)=>distance(a.position,g.motor.position)-distance(b.position,g.motor.position))[0]
      if(next)this.lock=next
      return
    }
    if(again&&(!g.book.has('chapter'+g.here)||g.here===6&&!g.book.has('r6/meal')))return
    this.trial=again?new Trial(g.here):undefined
    // A quick challenge can start before the final guard has faded out.
    for(const guard of this.foes)if(!guard.alive)guard.root.visible=false
    const at=this.arena.center
    const boss=this.boss=this.spawn('boss','boss'+g.world.land.id,at)
    if(this.trial)boss.health=boss.max=Math.round(boss.max*1.35)
    const root=boss.actor.root
    root.rotation.y=heading(at,g.motor.position)
    g.effects.clear()
    g.audio.play('boss');g.effects.burst('bell',root.position,root.rotation.y,2.2)
    g.director.begin(root,again&&g.here?[
      prose(t('trialTitle',{boss:boss.name}),t('echoTip',{tip:counsels[g.here]}),'boss'),
    ]:again?[
      prose(t('meadowTrial'),t('emptyBell'),'boss'),
    ]:g.here?g.village.battleLines:[
      prose(t('firstRing'),t('bellRises'),'boss'),
      prose(boss.name,t('bellScratching'),'boss'),
    ],()=>{
      this.health=this.maxHP
      g.party.reset()
      this.lock=boss;this.danger=5
      g.camera.reset(heading(g.motor.position,boss.position)-Math.PI)
      if(g.saveData.settings.guides)this.signal(again&&g.here?t('dodgeEcho'):g.here?t('dodgeRed'):t('dodgeBeat'),2.6)
    },2.59)
  }
  stow(){
    this.returnSpot=undefined
    this.queued=this.charge=this.skillBuffer=this.jumpWindow=this.breakWindow=this.comboWindow=0
    this.aimedYaw=this.lock=this.active=undefined
    this.heavy=this.wind=this.wasHeld=false
    this.pose={}
  }
  clear(removeAll=false) {
    this.trial=undefined
    this.returnSpot=undefined
    this.incoming.clear()
    if(this.boss||removeAll){
      for(const f of [...this.foes]){
        if(!removeAll&&!f.boss)continue
        this.game.camera.forget(f.actor.root)
        disposeTree(f.root);this.foes.splice(this.foes.indexOf(f),1)
      }
      this.boss=undefined
    }
    if(removeAll){
      for(const c of this.crates){this.game.camera.forget(c.model);disposeTree(c.model)}
      this.crates=[]
    }
    this.lure=undefined
    this.immune=this.flinch=this.shield=this.charge=this.slowTime=this.timeLock=this.stopped=0
    this.danger=this.comboWindow=this.comboTimer=this.skillTime=this.hits=this.red=this.winAt=0
    this.queued=this.skillBuffer=this.counter=this.breakWindow=this.jumpWindow=0
    this.aimedYaw=undefined
    this.pose={};this.active=undefined;this.finisher=this.lock=undefined
    this.heavy=this.used=this.wind=this.wasHeld=this.defeated=false
    this.health=this.maxHP
    for(const f of this.foes)if(f.alive)f.reset()
    this.hud.message('',0)
  }
  toggle(){
    if(this.lock){
      this.lock=undefined;this.game.audio.play('back',0,.62);return
    }
    this.lock=this.target(17)
    if(this.lock)this.game.audio.play('chime',0,.5,1.36)
    else this.signal(t('noTarget'),1)
  }
  target(limit=6,yaw=this.game.motor.facing,steered=false){
    const p=this.game.motor.position
    if(this.lock?.alive&&distance(this.lock.position,p)<=limit+this.lock.radius)return this.lock
    let entity:Enemy|undefined,best=Infinity
    for(const foe of this.foes){
      if(!foe.alive)continue
      const score=targetScore(p,yaw,foe.position,limit+foe.radius,steered)
      if(score<best){best=score;entity=foe}
    }
    return entity
  }
  mayStrike(enemy:Enemy){
    return !this.foes.some(e=>e!==enemy&&e.alive&&((e.state==='wind'&&e.part<.35)||e.state==='strike')&&distance(e.position,enemy.position)<7.2)
  }
  steer(foe:Enemy){
    const p=foe.position,player=this.game.motor.position
    const push=(x:number,z:number,r:number)=>{
      const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
      if(d<r&&d>.001){p.x+=dx*(r/d-1);p.z+=dz*(r/d-1)}
    }
    if(foe.state!=='strike'||foe.attack!=='charge'){
      if(!foe.boss)push(player.x,player.z,foe.radius+.26)
      for(const other of this.foes)if(other!==foe&&other.alive)push(other.position.x,other.position.z,(other.radius+foe.radius)*.88)
    }
    if(!foe.boss){
      for(const w of this.game.world.walls){
        if(Math.abs(w.x-p.x)>w.width*.6+1.51||Math.abs(w.z-p.z)>w.depth*.6+1.51)continue
        push(w.x,w.z,foe.radius*.76+Math.min(w.width,w.depth)*.51)
      }
    }
    this.game.party.powers.repel(foe)
    const center=foe.boss?this.arena.center:foe.home
    const r=foe.boss?this.arena.radius-foe.radius:8.3
    const d=distance(center,p)
    if(d>r){p.x=center.x+(p.x-center.x)*r/d;p.z=center.z+(p.z-center.z)*r/d}
    // Hold the guardian over its telegraph. Let a roll pass underneath,
    // then ease the player out on the far side, swept against the scenery.
    if(!foe.boss||foe.state==='strike'&&foe.attack==='charge')return
    const m=this.game.motor,space=distance(player,p)
    if(space>=bossSpace||m.roll||this.game.party.fusion.active||this.game.party.powers.moving)return
    const yaw=space<.001?foe.yaw:heading(p,player)
    const correction=this.x0.set(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(Math.min(.34,bossSpace-space))
    m.physics.move(player,correction,m.grounded)
  }
  perfect(){
    if(this.slowTime>0)return
    const g=this.game
    this.slowTime=.78;this.counter=1.51;this.immune=.52
    g.party.fusion.earn(31)
    if(g.saveData.gear[1]==='wick')g.party.cooldown=Math.max(0,g.party.cooldown-3)
    if(active(g.saveData,1,1)){
      const n=Math.min(Math.round(.08*this.maxHP),this.maxHP-this.health)
      if(n>0){
        this.health+=n
        g.effects.burst('heal',g.motor.position,0,.87)
        this.float(g.motor.position,t('heal',{amount:Math.ceil(n)}),'nature')
      }
    }
    this.signal(t('perfectDodge'),1.12)
    g.audio.play('perfect');g.input.haptics.pulse('dodge')
    g.effects.burst('perfect',g.motor.position,g.motor.facing)
    this.skillTime=Math.max(0,this.skillTime-2)
  }
  primeCounter(seconds:number){this.counter=Math.max(this.counter,seconds)}
  hurt(foe:Enemy,damage:number){
    const g=this.game,m=g.motor
    if(this.immune>0||this.defeated||m.invulnerable)return
    const n=Math.max(1,Math.round(damage*(this.trial?1.15:1)*(1+.056*g.world.land.id+.11*(g.saveData.run-1))*(1-this.armor)))
    if(this.shield>0){
      if(n>=this.health)g.awards.earn('fight-shield')
      g.party.fusion.earn(21)
      this.shield=Math.max(0,this.shield-1.43);this.immune=.58
      g.effects.burst('shield',m.position,m.facing);g.audio.play('guard');g.input.haptics.pulse('guard')
      this.float(m.position,t('block'),'nature')
      return
    }
    this.returnSpot=undefined
    if(this.trial)this.trial.hurt=true
    this.health=Math.max(0,this.health-n);this.red=1;this.immune=.76
    this.flinch=.265;this.comboTimer=this.hits=this.charge=this.queued=0
    this.active=undefined;this.heavy=this.wind=this.wasHeld=false
    g.camera.shake=.147;m.push(heading(foe.position,m.position),foe.boss?13:7)
    this.float(m.position,'−'+n,'hurt',2.1)
    g.effects.burst('hit',this.x0.copy(m.position).setY(m.position.y+1),m.facing,.84,0xff776b)
    g.audio.play('hurt');g.input.haptics.pulse('hurt')
    if(this.health<=0&&!g.party.rescue())this.fall(foe)
  }
  private fall(foe:Enemy){
    const g=this.game
    this.defeated=true;g.audio.play('defeat')
    g.ui.screen('paused',g.input)
    const line=g.party.spent?t('floorCatch'):
      this.trial?t('echoFalls'):
      foe.kind==='scout'?t('cupBite'):
      foe.kind==='brute'?t('pounded'):
      foe.kind==='caster'?t('candleAim'):
      t('sitDown',{foe:foe.name})
    g.ui.panel('defeat',t('lost'),g.place,`<article><p>${line}</p><p>${t('keepProgress')}</p></article>${option('return',t('returnTo',{place:stopName[g.here]}),'home')}`,'return')
  }
  vanquished(foe:Enemy) {
    this.game.camera.forget(foe.actor.root)
    const g=this.game,isBoss=foe.boss
    const replay=isBoss&&this.trial
    const amount=replay?replay.finish(g.saveData):isBoss?125:reward(g.saveData,foe.kind==='brute'?21:14)
    if(this.lock===foe)this.lock=undefined
    const first=replay?amount>0:g.book.find(foe.id,amount)
    if(first){g.party.gain(isBoss?4:1);g.party.gain(isBoss?3:1,g.saveData.lead)}
    if(first)this.float(foe.position,t('coins',{amount}),'nature',foe.top+.55)
    this.soundAt(isBoss?'win':'break',foe.position)
    g.effects.burst(isBoss?'fusion':'vanish',foe.position,foe.yaw,isBoss?1.88:1.14)
    if(isBoss){
      g.book.mark(foe.id);this.winAt=1.55;this.immune=2.5;this.timeLock=0
      if(g.party.spent)g.awards.earn('fight-egg')
      const result=replay?(replay.hurt?t('trialWin'):t('perfectWin')):
        t('freed',{boss:foe.name,line:victoryLines[g.here]})
      this.signal(result,2.46)
      g.camera.shake=.093
    }
    g.village.refresh();g.save();g.status()
  }
  private begin(kind:Blow,dx:number,dz:number) {
    const g=this.game,m=g.motor
    const spec=blows[kind]
    this.active=kind;this.progress=0;this.used=false
    this.power=(kind==='heavy'?.85+.38*clamp(this.charge/chargeFull):1)*(this.counter>0?2:1)
    this.release=kind==='heavy'&&g.saveData.lead==='sigma'?smooth(.18,.68,this.charge):0
    this.charge=this.queued=0;this.heavy=false
    this.comboWindow=.97
    const directed=kind==='heavy'?this.aimedYaw:undefined
    const yaw=directed??(Math.hypot(dx,dz)>.21?Math.atan2(dx,dz):m.facing)
    const target=kind==='finish'?this.finisher:this.target(this.reach(kind)+.86,yaw,directed!==undefined)
    this.punchTarget=g.saveData.lead==='sigma'&&(kind==='jab'||kind==='cross'||kind==='rise'||kind==='heavy')?
      target:undefined
    if(kind==='heavy')this.aimedYaw=undefined
    this.aim=target?heading(m.position,target.position):yaw
    m.facing=this.aim
    if(kind==='air')m.velocity.y=-24
    if(kind==='finish'&&target){
      this.immune=1.07;this.slowTime=.43
      strikePoint(m.position,target,this.mark,g.saveData.lead)
      m.push(this.aim,plant(m.position,target))
      this.signal(t('fallingStar'),.81)
      g.audio.play('drawStar')
      return
    }
    if(kind==='skill'){
      this.skillTime=5.35*this.cooldownScale;this.immune=.47;g.audio.play('spell')
    }
    if(spec.travel)m.push(this.aim,spec.travel)
    g.audio.play(kind==='heavy'||kind==='rise'?'heavy':'punch',0,.62,.91+this.index*.069)
  }
  // Track the near side through windup. Keep the contact fixed while
  // the enemy recoils. The damage arc and the player's capsule stay put.
  private aimPunch(foe:Enemy,kind:Blow){
    const from=this.game.motor.position
    const d=Math.max(.001,distance(from,foe.position))
    const reach=this.reach(kind)
    const travel=clamp(d-.64*foe.radius,.32,reach)
    this.knuckles.lerpVectors(from,foe.position,travel/d)
    this.knuckles.y=foe.position.y+foe.top*(kind==='rise'?.64:.47)
  }
  private canTouch(target:XZ,r:number,arc:number) {
    const p=this.game.motor.position
    const d=distance(p,target)
    if(d>r)return false
    const ahead=((target.x-p.x)*Math.sin(this.aim)+(target.z-p.z)*Math.cos(this.aim))
    return d<.95||ahead>=d*Math.cos(arc)
  }
  private connect(kind:Blow) {
    const g=this.game,m=g.motor
    g.village.event(kind)
    const spec=blows[kind],strong=['heavy','finish','air','skill','rise'].includes(kind)
    if(kind==='skill'&&g.saveData.lead!=='frog'){
      g.party.cast(g.saveData.lead,false)
      return
    }
    const reach=this.reach(kind)
    const power=this.damageMultiplier*this.power*(g.saveData.gear[0]==='blade'?1.18:1)
    const finish=kind==='finish'
    const effect=kind==='air'||kind==='skill'?'slam':kind==='rise'?'uppercut':'slash'
    if(!finish)g.effects.burst(effect,m.position,this.aim,kind==='skill'?1.55:strong?1.17:.83)
    let landed=false
    for(const foe of this.foes){
      if(!foe.alive||!this.canTouch(foe.position,reach+foe.radius*.54,spec.arc))continue
      if(Math.abs(foe.position.y-m.position.y)>3.4)continue
      const actualFinish=finish&&foe===this.finisher
      const interrupt=kind==='air'&&foe.wind
      const overkill=kind==='heavy'&&foe.health<=foe.max*.1
      const hit=foe.damage(spec.power*power,this.force(kind),heading(m.position,foe.position),strong?8.5:2.6,actualFinish)
      if(!hit)continue
      if(interrupt&&foe.state==='exposed')g.awards.earn('fight-interrupt')
      if(overkill&&!foe.alive)g.awards.earn('fight-overkill')
      landed=true
      g.party.fusion.earn(strong?17:11)
      this.hits++;this.comboTimer=2.21
      this.float(foe.position,String(hit),strong?'strong':'',foe.top*.83)
      if(actualFinish){
        g.effects.burst('starfall',this.mark,this.aim,foe.boss?1:.83)
        this.soundAt('starfall',this.mark,.94)
      }else{
        const impact=this.pulse.copy(foe.position)
        impact.y+=foe.top*.47
        g.effects.burst(strong?'critical':'hit',impact,this.aim,strong?1.36:1)
        this.soundAt(strong?'heavy':'hit',impact,.93,.87+(this.hits%4)*.08)
      }
    }
    for(const c of this.crates){
      if(!c.model.visible||!this.canTouch(c.model.position,reach+.5,spec.arc))continue
      c.model.visible=false
      g.effects.burst('break',c.model.position,this.aim)
      this.soundAt('break',c.model.position)
      const amount=reward(g.saveData,9)
      if(g.book.find(c.id,amount)){
        g.effects.burst('coin',c.model.position,this.aim);this.float(c.model.position,t('coins',{amount}),'nature')
        g.save()
      }
      landed=true
    }
    if(landed){
      g.input.haptics.pulse(finish?'finish':strong?'break':'hit')
      this.stopped=finish?.113:strong?.07:.036
      this.counter=0
      g.camera.shake=strong?.121:.052
      this.danger=4.29
    }else if(strong)g.camera.shake=.042
  }
  private advance(dt:number,dx:number,dz:number){
    const g=this.game,m=g.motor,h=g.input
    const held=h.held('attack')
    if(h.pressed('attack'))this.queued=.23
    if((held||this.wasHeld)&&h.aimed&&!this.lock)this.aimedYaw=g.camera.yaw+Math.PI
    if(!held&&!this.heavy&&!this.wasHeld)this.aimedYaw=undefined
    if(h.pressed('skill'))this.skillBuffer=.23
    if(held&&!m.roll&&!this.flinch){
      const before=this.charge
      this.charge=Math.min(1.21,this.charge+dt)
      if(this.charge>=chargeReady&&!this.wind){
        this.wind=true;g.audio.play('charge')
        h.haptics.pulse('charge')
      }
      if(before<chargeFull&&this.charge>=chargeFull){
        g.audio.play('chime',0,.48,1.42)
        h.haptics.pulse('ready')
      }
    }else if(!held&&this.wasHeld){
      if(this.charge>=chargeReady){this.heavy=true;this.queued=.45}
      else this.charge=0
      this.wind=false
    }
    this.wasHeld=held
    if(this.active){
      const kind=this.active,s=blows[kind]
      this.progress+=dt
      if(kind==='finish'&&!this.used&&this.finisher?.alive){
        this.aim=heading(m.position,this.finisher.position)
        strikePoint(m.position,this.finisher,this.mark,g.saveData.lead)
        closeStep(m,this.finisher,g.saveData.lead,g.here,this.aim,this.progress,dt)
      }
      if(!this.used&&this.punchTarget){
        if(this.punchTarget.alive)this.aimPunch(this.punchTarget,kind)
        else this.punchTarget=undefined
      }
      if(!this.used&&this.progress>=s.contact&&(kind!=='air'||m.grounded||this.altitude<.31)){
        this.used=true;this.connect(kind)
      }
      if(this.progress>=s.duration){
        if(kind==='air'&&!this.used)this.connect(kind)
        this.active=undefined
      }
    }
    if(this.flinch||m.roll||this.active)return
    if(this.skillBuffer>0&&this.skillTime<=0){
      this.skillBuffer=0;this.begin('skill',dx,dz)
    }else if(this.queued>0){
      const kind=!m.grounded?'air':this.canFinish?'finish':this.heavy?'heavy':chain[this.index]
      this.index=kind===chain[this.index]?(this.index+1)%chain.length:0
      this.begin(kind,dx,dz)
    }
  }
  private posePlayer(){
    const s=this.active
    const t=s?this.progress/blows[s].duration:0
    const crest=s?blows[s].contact/blows[s].duration:.35
    const pulse=s?(t<crest?smooth(.02,crest,t):1-smooth(crest,.926,t)):0
    this.pose={
      punch:s==='finish'?drive(this.progress):s==='cross'||s==='heavy'?-pulse:s==='rise'||s==='jab'?pulse:0,
      contact:s==='finish'?this.mark:undefined,
      punchAt:s&&this.punchTarget&&pulse?this.knuckles:undefined,
      weapon:s&&this.punchTarget?this.game.saveData.gear[0]:undefined,
      swing:s==='wheel'?pulse:0,
      slam:s==='air'||s==='skill'?pulse:0,
      hurt:this.red*.68,charge:s==='finish'?windBack(this.progress):
        s?this.release*(1-smooth(0,crest,t)):smooth(.18,.68,this.charge),
      stance:this.flinch>0?'stun':'walk',
    }
    if(s==='skill'&&this.game.saveData.lead==='sigma'){
      this.pose.slam=0
      this.pose.halt=smooth(0,.313,t)*(1-smooth(.637,1,t))
    }
  }
  step(real:number,dx:number,dz:number) {
    const g=this.game,m=g.motor,h=g.input
    // An OS cancellation, controller unplug or pause is not a release.
    // Keep a strike that already started, discard pending charged inputs.
    if(h.attackInterrupted!==this.interruption){
      this.interruption=h.attackInterrupted
      this.aimedYaw=undefined
      this.jumpWindow=this.breakWindow=this.charge=this.queued=this.skillBuffer=0
      this.heavy=this.wind=this.wasHeld=false
    }
    if(this.trial&&this.boss?.alive)this.trial.ticks++
    if(this.stopped>0){
      this.stopped=Math.max(0,this.stopped-real)
      if(h.pressed('attack'))this.queued=.275
      if(h.pressed('skill'))this.skillBuffer=.18
      if(h.pressed('fusion'))g.party.fusion.buffer()
      if(h.pressed('dodge'))this.breakWindow=.16
      if(h.pressed('jump'))this.jumpWindow=.16
      return
    }
    this.timeLock=Math.max(0,this.timeLock-real)
    this.slowTime=Math.max(0,this.slowTime-real)
    const dt=this.slowTime>0?real*.345:real
    g.party.step(real)
    const playerTime=this.slowTime>0?real*.76:real
    for(const key of ['flinch','immune','danger','comboTimer','shield'] as const)this[key]=Math.max(0,this[key]-dt)
    for(const key of ['queued','skillTime','skillBuffer','comboWindow','counter','breakWindow','jumpWindow'] as const)this[key]=Math.max(0,this[key]-playerTime)
    this.red=Math.max(0,this.red-real*3.59)
    if(this.comboWindow<=0)this.index=0
    if(this.comboTimer<=0)this.hits=0
    if(this.lock&&(!this.lock.alive||distance(this.lock.position,m.position)>19.8))this.lock=undefined
    if(h.pressed('lock'))this.toggle()
    if(this.active!=='finish')this.finisher=opening(this.foes,m.position,m.facing,this.lock)
    const fused=g.party.fusion.active||g.party.powers.moving
    if(fused){
      this.active=undefined;this.charge=this.queued=this.flinch=this.skillBuffer=0
      this.heavy=this.wind=this.wasHeld=false
    }
    const dodge=!fused&&(h.pressed('dodge')||this.breakWindow>0)
    this.breakWindow=0
    if(dodge&&m.dodgeCooldown<=0&&this.active!=='finish'){
      this.active=undefined;this.charge=this.queued=this.flinch=0;this.heavy=this.wind=this.wasHeld=false
    }
    if((!dodge||this.active==='finish')&&!fused&&!g.village.fetch?.occupied)this.advance(playerTime,dx,dz)
    if(h.pressed('jump')&&!fused)this.jumpWindow=.135
    const jump=this.jumpWindow>0&&!this.active&&!fused
    if(jump||fused)this.jumpWindow=0
    const before=m.roll,grounded=m.grounded
    // The first roll step can already cross a rim. Judge the takeoff
    // point, so rolling out of the last few centimetres still counts.
    this.x0.copy(m.position)
    const rapid=active(g.saveData,2,1)||g.party.has('rabbit')
    const speed=this.active?2.58:this.charge>.36?3.24:6.32*(rapid?1.12:1)
    if(!g.party.powers.move(real,dx,dz))m.update(playerTime,{
      x:dx,z:dz,jump,jumpHeld:h.held('jump'),dodge:dodge&&this.active!=='finish',
      canGlide:g.party.has('rooster'),doubleJump:g.party.has('rabbit'),speed,rapid,face:this.active?this.aim:this.lock?heading(m.position,this.lock.position):this.charge>.15?this.aimedYaw:undefined,freeze:fused||this.flinch>0||this.active==='finish',
    })
    if(!before&&m.roll>0&&!m.diving&&!this.timeLock&&!this.slowTime){
      const p=this.x0,y=p.y-g.world.land.floor(p.x,p.z)
      const first=this.incoming.source
      const dodged=first?.testDodge(p,y)||this.foes.some(foe=>foe!==first&&foe.testDodge(p,y))
      if(dodged&&grounded)this.returnSpot={at:p.clone(),until:g.played+1.65,left:false}
    }
    if(this.boss?.alive&&distance(m.position,this.arena.center)>this.arena.radius+1.4){
      const p=m.position,c=this.arena.center,scale=(this.arena.radius+1.4)/distance(p,c)
      p.set(c.x+(p.x-c.x)*scale,p.y,c.z+(p.z-c.z)*scale)
      m.physics.warp(p)
    }
    for(const foe of this.foes){
      if(!foe.root.visible&&!foe.alive)continue
      if(!this.timeLock||!foe.alive)foe.tick(dt)
      if(foe.aggro)this.danger=4.48
      if(this.defeated)return
    }
    // Only track a real, grounded perfect dodge. Require the player to leave
    // the spot first, so a roll into a wall cannot count as a round trip.
    const spot=this.returnSpot
    if(spot){
      if(g.played>spot.until||fused||this.active||m.diving)this.returnSpot=undefined
      else if(!spot.left)spot.left=distance(m.position,spot.at)>1.5
      else if(m.grounded&&!m.roll&&m.position.distanceToSquared(spot.at)<=.25**2){
        this.returnSpot=undefined
        g.awards.earn('fight-polite')
      }
    }
    this.incoming.update(this)
    if(this.winAt>0){
      this.winAt-=dt
      if(this.winAt<=0){
        if(this.boss){
          disposeTree(this.boss.root)
          this.foes.splice(this.foes.indexOf(this.boss),1)
        }
        this.boss=undefined
        this.health=this.maxHP
        if(this.trial){
          this.danger=0
          g.ui.toast(this.trial.result,5100)
        }
        else if(g.here){
          this.danger=0
          g.village.won()
        }
        else g.ui.toast(t('fetchDog'),3e3)
        this.trial=undefined
      }
    }
    if(g.ui.mode!=='playing')return
    if(!this.activeFight&&this.health<this.maxHP)this.health=Math.min(this.maxHP,this.health+dt*7)
    if(this.activeFight)this.tutorial=Math.max(0,this.tutorial-real)
    g.audio.scene(g.here,this.music)
    this.posePlayer()
    if(fused)g.party.fusion.pose(real,this.pose)
  }
  animate(dt:number) {
    this.root.visible=this.game.ui.mode!=='title'
    if(!this.root.visible)return
    const active=this.game.ui.mode==='playing'
    for(const f of this.foes){
      const visible=!active&&this.game.director.focus===f.actor.root
      if(active||visible)f.animate(this.stopped>0||this.timeLock>0&&f.alive?0:this.slowTime>0?dt*.345:dt)
    }
    if(active)this.hud.update(dt)
  }
}
