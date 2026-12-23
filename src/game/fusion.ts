import { t } from '../i18n/battle.ts'
import * as T from 'three'
import { clamp, distance, heading, smooth, turn } from '../engine/math.ts'
import type { Party } from './party.ts'
import { active } from './economy.ts'
import { bondLevel } from './souls.ts'
import { action,el } from '../ui/shell.ts'
import type { Pose } from '../art/hero.ts'

import { moves,together } from './resonance.ts'

/** One charge per pair. Successful contact, guarding and perfect rolls
 * earn it. Switching order preserves it, changing the team starts over. */
export class Fusion {
  charge=0
  private team=''
  private age=-1
  private aim=new T.Vector3()
  private start=new T.Vector3()
  private wing=new T.Vector3()
  private struck=false
  private requested=0
  private button:HTMLElement
  private ring:HTMLElement
  private badge:HTMLElement
  private last=-1
  private yaw=0
  private move=moves.dawn
  constructor(private party:Party){
    el('actions').insertAdjacentHTML('beforeend',action('fusion',t('fusionSkill'),'G'))
    this.button=el('actions').querySelector('[data-action=fusion]')!
    this.button.hidden=true
    this.ring=el('actions').querySelector('[data-action=partner]')!
    this.ring.insertAdjacentHTML('beforeend','<span class="resonance"></span>')
    const badge=document.createElement('div')
    badge.id='together'
    badge.hidden=true
    el('hud').appendChild(badge)
    this.badge=badge
  }
  get active(){return this.age>=0}
  get ready(){return this.charge>=100&&!this.active}
  get attack(){return this.move.title}
  sync(){
    const {leadId,buddyId}=this.party
    const team=buddyId?[leadId,buddyId].sort().join('+'):''
    if(team!==this.team){this.team=team;this.charge=0;this.stop()}
    if(buddyId)this.move=moves[together(leadId,buddyId)]
    this.relabel()
    this.render()
  }
  relabel(){
    this.button.ariaLabel=this.button.title=this.move.title+' · '+(this.party.g.input.labels?.fusion??'G')
  }
  stop(){this.age=-1;this.struck=false;this.requested=0}
  buffer(){if(this.ready)this.requested=.28}
  earn(amount:number){
    if(!this.team||this.active||this.ready)return
    const {state,leadId,buddyId,g}=this.party
    if(!buddyId)return
    const bond=bondLevel(state,leadId)+bondLevel(state,buddyId)
    this.charge=Math.min(100,this.charge+amount*(.93+.035*bond)*(active(state,2,2)?1.25:1))
    if(this.ready)g.audio.play('chime',0,.83,1.25)
  }
  private begin(){
    const {g,buddy}=this.party,f=g.fight,m=g.motor
    const foe=f.target(10.5)
    if(!foe||!buddy||!foe.alive||f.flinch>0||m.roll>0)return
    if(foe.state==='rage'){this.requested=0;f.signal(t('fusionWait'));return}
    this.aim.copy(foe.position);this.start.copy(m.position)
    this.wing.copy(buddy.root.position)
    this.yaw=heading(this.start,this.aim)
    this.requested=this.charge=this.age=0;this.struck=false
    f.immune=1.44;f.slowTime=1.08
    g.effects.burst('fusion',m.position,this.yaw,1.28,this.move.color)
    g.effects.burst('fusion',buddy.root.position,this.yaw,.78,this.move.color)
    g.audio.play('fusion')
    f.signal(t('fusion',{move:this.move.title}),1.4)
    if(this.move===moves.courier)m.push(this.yaw,Math.min(37,6*distance(this.start,this.aim)))
  }
  private land(echo=false){
    const {g}=this.party,f=g.fight,m=g.motor
    const move=this.move
    this.struck=true
    if(move===moves.sunrise){
      this.party.powers.still(4.9)
      f.skillTime=0;this.party.cooldown=0
      g.effects.burst('bell',this.aim,this.yaw,2.12,move.color)
    }
    if(move===moves.mirage){
      this.party.powers.decoy(this.aim,6.27)
      g.effects.burst('vanish',this.aim,this.yaw,1.92,move.color)
    }
    if(move===moves.cauldron){
      this.party.powers.brew(this.aim,8.21,move.reach)
      f.health=Math.min(f.maxHP,f.health+Math.ceil(f.maxHP*.24))
    }
    if(move===moves.moon){
      g.effects.burst('jump',this.aim,this.yaw,2.15,move.color)
      m.dodgeCooldown=0
      f.immune=Math.max(f.immune,1.78)
    }
    if(move===moves.rooftops){
      for(let i=0;i<3;i++)g.effects.burst('slash',this.aim,this.yaw+i*2.094,1.85,move.color)
      f.primeCounter(2.95)
      f.slowTime=Math.max(f.slowTime,1.51)
    }
    if(move===moves.pearls)g.effects.burst('frost',this.aim,this.yaw,2.61,move.color)
    if(move===moves.silk){this.party.powers.wall(this.yaw);f.shield=Math.max(f.shield,5.5)}
    if(move===moves.lantern){
      f.health=Math.min(f.maxHP,f.health+Math.round(f.maxHP*.57));f.immune=Math.max(f.immune,2.47)
      g.effects.burst('revive',m.position,this.yaw,2.32)
    }
    if(move===moves.amber)g.effects.burst('grapple',this.aim,this.yaw,2.11,0xff997f)
    if(move===moves.dunes)g.effects.burst('dust',this.aim,this.yaw,2.73,0xfbb976)
    if(move===moves.merchant){
      g.effects.burst('coin',this.aim,this.yaw,1.75,0xffe797)
      f.skillTime*=.32;this.party.cooldown*=.32
    }
    if(move===moves.morning)g.effects.burst('petals',this.aim,this.yaw,2.4,0xffe38f)
    if(move===moves.compost)g.effects.burst('dust',this.aim,this.yaw,2.22,0xcefa7f)
    if(move===moves.dawn)f.shield=Math.max(f.shield,3.93)
    else if(move===moves.patrol){
      f.shield=Math.max(f.shield,2.24)
      f.health=Math.min(f.maxHP,f.health+Math.round(f.maxHP*.32))
      g.effects.burst('heal',m.position,this.yaw,1.47)
    }
    for(const foe of f.foes){
      if(!foe.alive||distance(foe.position,this.aim)>move.reach+foe.radius*.6)continue
      if(move===moves.pearls)foe.slow=4.84
      if(move===moves.morning)foe.slow=Math.max(foe.slow,2.7)
      if(move===moves.compost)foe.poison=Math.max(foe.poison,6)
      const n=foe.damage(move.strength*(move===moves.moon&&echo?.65:1)*f.damageMultiplier*(g.saveData.gear[1]==='star'?1.3:1),move.guard,heading(this.start,foe.position),10)
      if(n>0){f.float(foe.position,String(n),'strong',foe.top);f.hits++;f.comboTimer=2.21}
    }
    g.effects.burst('slam',this.aim,this.yaw,move.reach*.38,move.color)
    g.effects.burst('critical',this.aim,this.yaw,1.76)
    g.audio.play('heavy')
    g.camera.shake=.142;f.stopped=.082
    if(echo)return
    this.party.gain(1);this.party.gain(1,this.party.leadId)
  }
  step(dt:number){
    const {g}=this.party
    if(this.party.powers.moving)return
    if(g.input.pressed('fusion'))this.buffer()
    if(this.requested>0){this.requested-=dt;this.begin()}
    if(!this.active)return
    this.age+=dt
    if(this.age>=.624&&!this.struck)this.land()
    if((this.move===moves.call||this.move===moves.moon)&&this.age>=.934&&this.age-dt<.934){
      this.aim.copy(g.fight.target(7)?.position??this.aim)
      this.land(true)
    }
    if(this.age>=1.145)this.stop()
  }
  pose(dt:number,pose:Pose){
    if(!this.active)return
    const m=this.party.g.motor,t=this.age
    m.facing=turn(m.facing,this.yaw,1-Math.exp(-dt*22))
    const gather=this.party.leadId==='sigma'?smooth(0,.179,t):1
    pose.charge=gather*(1-smooth(.317,.467,t))
    pose.slam=smooth(.31,.607,t)*(1-smooth(.68,1.06,t))
    pose.punch=pose.slam
  }
  guide(position:T.Vector3){
    const t=this.age
    const a=smooth(0,.625,t),b=smooth(.627,1.135,t)
    const arc=Math.sin(Math.PI*a)+.54*Math.sin(Math.PI*b)
    position.lerpVectors(this.wing,this.aim,a).lerp(this.wing,b)
    position.y+=arc*(this.move===moves.courier?1.83:2.48)
    position.x+=Math.cos(this.yaw)*arc*1.1
    position.z-=Math.sin(this.yaw)*arc*1.1
  }
  render(){
    const g=this.party.g
    const level=Math.floor(clamp(this.charge/100)*100)
    const available=this.ready&&!!g.fight.target(10.5)
    this.button.hidden=this.badge.hidden=!available
    if(this.last!==level){
      this.last=level
      this.ring.style.setProperty('--bond',level+'%')
      this.ring.classList.toggle('full',level===100)
    }
    if(available){
      const label=t('fusionKey',{key:g.input.labels?.fusion??'G',move:this.move.title})
      if(label!==this.badge.textContent)this.badge.textContent=label
    }
  }
}
