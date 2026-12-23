import { t } from '../i18n/battle.ts'
import { locale } from '../i18n/core.ts'
import { souls } from '../game/souls.ts'
import * as T from 'three'
import { chargeFull, chargeReady } from '../game/attacks.ts'
import type { Combat } from '../game/combat.ts'
import { clamp, distance, heading } from '../engine/math.ts'
import { el, round, action } from './shell.ts'
import './fight.css'

// An unchanged combat frame should leave text nodes and visibility alone.
function setHidden(node:HTMLElement,hidden:boolean){
  if(node.hidden!==hidden)node.hidden=hidden
}

function setText(node:Element,text:string){
  if(node.textContent!==text)node.textContent=text
}

export class FightHUD {
  private stack:HTMLElement
  private signal:HTMLElement
  private boss:HTMLElement
  private call:HTMLElement
  private direction:HTMLElement
  private roll:HTMLElement
  private key:HTMLElement
  private vitals:HTMLElement
  private hint:HTMLElement
  private tags:HTMLElement[]=[]
  private fills:HTMLElement[]=[]
  private focus:HTMLElement
  private move:HTMLElement
  private count:HTMLElement
  private gauge:HTMLElement
  private stroke:SVGPathElement
  private shape=new T.Vector3()
  private time=0
  private timer=0
  private language=locale()
  private messageLanguage=locale()
  constructor(readonly f:Combat) {
    el('actions').insertAdjacentHTML('beforeend',action('skill',souls.frog.skill,'Q'))
    el('hud').querySelector('.toolbar')!.insertAdjacentHTML('afterbegin',round('lock',t('lockOn',{key:'F'}),'lock'))
    el('hud').insertAdjacentHTML('beforeend',`
      <div id="fight">
        <div id="boss" hidden><strong></strong><div class="gauge"><i></i></div><div class="gauge guard"><i></i></div></div>
        <div id="signal" hidden></div>
        <div id="call" hidden></div>
        <div id="offscreen" hidden aria-hidden="true">
          <svg viewBox="0 0 42 22"><path d="M2 17 21 2l19 15-19-6Z"/></svg>
        </div>
        <div id="rollKey" hidden></div>
        <div id="vitals" hidden><div class="gauge"><i></i></div><span></span></div>
        <div id="combo" hidden></div>
        <div id="focus" hidden><svg viewBox="0 0 24 24" stroke="currentColor" fill="none">
          <path d="M8 4H5L3 6v3m0 6v3l2 2h3m8 0h3l2-2v-3m0-6V6l-2-2h-3"/>
        </svg></div>
        <div id="windup" hidden aria-hidden="true">
          <svg viewBox="0 0 34 78" fill="none" stroke-linecap="round">
            <path d="M4 72 Q34 42 4 12" stroke="#192a30" stroke-width="6"/>
            <path d="M4 72 Q34 42 4 12" stroke="#fbf1d34f" stroke-width="3"/>
            <path class="progress" d="M4 72 Q34 42 4 12" pathLength="1" stroke-dasharray="1" stroke="currentColor" stroke-width="3.6"/>
            <path d="M13 48 L24 50" stroke="#1d262c" stroke-width="4"/>
            <path d="M13 48 L24 50" stroke="#ffefb0" stroke-width="2"/>
            <path class="tip" d="M5 1 10 7 5 13 0 7Z" stroke="#273539" stroke-width="1.25"/>
          </svg>
        </div>
        <div id="battleHint" hidden></div>
      </div>
    `)
    this.stack=el('fight');this.signal=el('signal');this.boss=el('boss')
    this.vitals=el('vitals');this.focus=el('focus');this.hint=el('battleHint');this.count=el('combo')
    this.call=el('call');this.direction=el('offscreen');this.key=el('rollKey')
    this.roll=el('actions').querySelector('[data-action=dodge]')!
    this.gauge=el('windup')
    this.stroke=this.gauge.querySelector('.progress')!
    this.move=el('actions').querySelector('[data-action="skill"]')!
    this.fills=[...this.stack.querySelectorAll<HTMLElement>('.gauge i')]
    for(let k=0;k<6;k++){
      const node=document.createElement('div')
      node.className='tag';node.hidden=true
      node.innerHTML='<div class="gauge"><i></i></div><div class="gauge guard"><i></i></div>'
      this.tags.push(node);this.stack.appendChild(node)
    }
  }
  float(pos:T.Vector3,text:string,kind:string,height:number) {
    const num=document.createElement('span')
    num.className='pop '+kind
    num.textContent=text
    if(!this.project(num,pos,height))return
    this.stack.appendChild(num)
    num.addEventListener('animationend',()=>num.remove(),{once:true})
    window.setTimeout(()=>num.remove(),1100)
  }
  private project(el:HTMLElement,pos:T.Vector3,height:number) {
    this.shape.copy(pos);this.shape.y+=height
    this.shape.project(this.f.game.display.camera)
    if(this.shape.z>1||this.shape.z<0||Math.abs(this.shape.x)>1.04||this.shape.y< -1.07)return false
    el.style.left=(50+50*this.shape.x)+'%'
    el.style.top=clamp(50-50*this.shape.y,6.5,97)+'%'
    return true
  }
  message(s:string,t:number) {
    this.messageLanguage=locale()
    this.signal.textContent=s;this.timer=t
    this.signal.hidden=!s
    if(s&&!el('toast').classList.contains('pickup'))el('toast').hidden=true
  }
  private forecast() {
    const f=this.f,g=f.game,i=f.incoming
    const echo=f.boss?.refrain?.zone
    const cast=echo??f.boss?.wind
    setHidden(this.call,!cast||f.timeLock>0||f.slowTime>0)
    this.stack.classList.toggle('duel',!!f.boss?.alive)
    if(!this.call.hidden)setHidden(this.signal,true)
    if(cast&&!this.call.hidden){
      const inside=i.zone===cast
      const move=cast.strike.name
      const text=inside&&g.saveData.settings.guides?
        t(cast.strike.air?'jumpOrDodge':echo?'leavePurple':'leaveRed',{move}):move
      setText(this.call,text)
      this.call.classList.toggle('echo',!!echo)
      this.call.classList.toggle('threat',inside)
    }
    const armed=!!i.zone
    const control=g.input.touch&&!g.input.gamepad?this.roll:this.key
    setHidden(this.key,!armed||control!==this.key)
    this.roll.classList.toggle('warning',armed&&control===this.roll)
    this.roll.classList.toggle('evade',i.ready&&control===this.roll)
    if(!armed||!i.source)return setHidden(this.direction,true)
    if(control===this.key){
      const label=g.input.labels?.dodge??'Shift'
      setText(this.key,label)
      this.key.classList.toggle('evade',i.ready)
    }
    control.style.setProperty('--wind',clamp(1-i.remaining/i.span)+'turn')
    const source=i.source.position
    this.shape.copy(source);this.shape.y+=i.source.top*.5
    this.shape.project(g.display.camera)
    const offscreen=this.shape.z>1||Math.abs(this.shape.x)>.991||Math.abs(this.shape.y)>.96
    setHidden(this.direction,!offscreen)
    if(offscreen){
      const angle=heading(g.motor.position,source)-g.camera.yaw
      this.direction.style.transform='translate(-50%,-50%) rotate('+(Math.PI-angle)+'rad) translateY(-25vmin)'
      this.direction.classList.toggle('evade',i.ready)
    }
  }
  update(dt:number) {
    const f=this.f
    const p=f.game.motor.position
    const boss=f.boss
    this.timer-=dt
    this.time+=dt
    const changed=this.language!==locale()
    this.language=locale()
    if(this.timer<=0||this.messageLanguage!==this.language)setHidden(this.signal,true)
    this.forecast()
    setHidden(this.boss,!boss?.alive)
    if(boss?.alive){
      const phase=t(boss.phase===1?'phaseOne':'phaseTwo')
      setText(this.boss.firstElementChild!,f.trial?
        t('trialClock',{phase,clock:f.trial.clock}):t('bossPhase',{name:boss.name,phase}))
      this.fills[0].style.transform=`scaleX(${boss.health/boss.max})`
      this.fills[1].style.transform=`scaleX(${boss.guard/boss.maxGuard})`
    }
    const active=f.danger>0||!!boss?.alive
    el('hud').classList.toggle('battle',active)
    setHidden(this.vitals,!active&&f.health>=f.maxHP&&f.shield<=0)
    if(!this.vitals.hidden){
      this.fills[2].style.transform=`scaleX(${Math.max(0,f.health/f.maxHP)})`
      this.fills[2].classList.toggle('shielded',f.shield>0)
      const health=Math.ceil(f.health)+' / '+f.maxHP
      setText(this.vitals.lastElementChild!,f.shield>0?t('shield',{health}):health)
    }
    setHidden(this.count,f.hits<2||f.comboTimer<=0)
    if(changed||!this.count.hidden&&this.count.firstElementChild?.textContent!==String(f.hits)){
      this.count.innerHTML=`<strong>${f.hits}</strong> ${t('combo')}`
    }
    if(f.lock?.alive&&f.active!=='finish'){
      setHidden(this.focus,!this.project(this.focus,f.lock.position,f.lock.top*(f.lock.boss?.421:.56)))
    }else setHidden(this.focus,true)
    const key=el('hud').querySelector<HTMLElement>('[data-do=lock]')!
    if(changed)key.ariaLabel=key.title=t('lockOn',{key:f.game.input.labels?t('rightStick'):'F'})
    key.classList.toggle('tracking',!!f.lock)
    setHidden(key,!active&&!f.lock&&!f.target(11))
    const label=f.skillTime>0?String(Math.ceil(f.skillTime)):''
    if(this.move.dataset.remain!==label)this.move.dataset.remain=label
    this.move.classList.toggle('charging',f.active==='skill')
    const controls=el('actions')
    // Keep every target under the same finger. On small displays let
    // the close shot show through the control cluster for a moment.
    const cut=f.game.camera.companionStep
    if(cut&&f.game.input.touch)controls.style.opacity=(1-cut*(innerWidth<740?.67:.38)).toFixed(3)
    else if(controls.style.opacity)controls.style.removeProperty('opacity')
    const punch=controls.querySelector<HTMLElement>('[data-action=attack]')!
    const meadow=f.game.village.fetch
    const aim=meadow?.aiming
    const waiting=!!meadow?.occupied&&!aim
    setHidden(this.move,!!meadow?.occupied)
    setHidden(punch,waiting)
    const charge=aim?meadow.power*chargeFull:f.charge
    const ready=charge>=chargeReady,full=charge>=chargeFull
    setHidden(this.gauge,charge<.14||!this.project(this.gauge,p,1.12))
    if(!this.gauge.hidden){
      this.stroke.style.strokeDashoffset=String(1-clamp(charge/chargeFull))
      this.gauge.classList.toggle('ready',ready)
      this.gauge.classList.toggle('full',full)
    }
    punch.classList.toggle('charged',ready||f.canFinish)
    const term=aim?t('throwStick'):t('attack')
    if(punch.ariaLabel!==term){punch.ariaLabel=term;punch.title=term+' · '+(f.game.input.labels?.attack??'J')}
    const mode=aim?(full?t('longThrow'):t('toss')):f.canFinish?t('finisher'):full?t('fullPower'):ready?t('charging'):''
    if(punch.dataset.remain!==mode)punch.dataset.remain=mode
    this.stack.style.setProperty('--hit',String(clamp(f.red*.78)))
    this.stack.style.setProperty('--slow',String(clamp(f.slowTime*1.68)))
    let n=0
    for(const foe of f.foes) {
      if(foe.boss||!foe.alive||distance(foe.position,p)>10||n>=this.tags.length)continue
      const tag=this.tags[n++]
      setHidden(tag,!this.project(tag,foe.position,foe.top+.21))
      const bars=tag.querySelectorAll('i')
      bars[0].style.transform=`scaleX(${foe.health/foe.max})`
      bars[1].style.transform=`scaleX(${foe.guard/foe.maxGuard})`
    }
    while(n<this.tags.length)setHidden(this.tags[n++],true)
    setHidden(this.hint,!active||f.game.here!==0||f.game.book.has('chapter0')||!f.game.saveData.settings.guides||f.tutorial<=0||!!boss)
    if(!this.hint.hidden){
      const pad=f.game.input.labels
      const move=souls.frog.skill
      const hint=pad?t('padHint',{attack:pad.attack,skill:pad.skill,move}):
        f.game.input.touch?t('touchHint'):t('keyboardHint',{move})
      setText(this.hint,hint)
    }
  }
}
