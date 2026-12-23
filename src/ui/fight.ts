import * as T from 'three'
import { chargeFull, chargeReady } from '../game/attacks.ts'
import type { Combat } from '../game/combat.ts'
import { clamp, distance } from '../engine/math.ts'
import { el, round, action } from './shell.ts'
import { icon } from './icons.ts'
import './fight.css'

export class FightHUD {
  private stack:HTMLElement
  private signal:HTMLElement
  private boss:HTMLElement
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
  constructor(readonly f:Combat) {
    el('actions').insertAdjacentHTML('beforeend',action('skill','天墜拳','Q'))
    el('hud').querySelector('.toolbar')!.insertAdjacentHTML('afterbegin',round('lock','鎖定目標 · F','lock'))
    el('hud').insertAdjacentHTML('beforeend',`
      <div id="fight">
        <div id="boss" hidden><strong></strong><div class="gauge"><i></i></div><div class="gauge guard"><i></i></div></div>
        <div id="signal" hidden></div>
        <div id="vitals" hidden><div class="gauge"><i></i></div><span></span></div>
        <div id="combo" hidden></div>
        <div id="focus" hidden>${icon('lock')}</div>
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
    this.signal.textContent=s;this.timer=t
    this.signal.hidden=!s
    if(s&&!el('toast').classList.contains('pickup'))el('toast').hidden=true
  }
  update(dt:number) {
    const f=this.f
    const p=f.game.motor.position
    const boss=f.boss
    this.timer-=dt
    this.time+=dt
    if(this.timer<=0)this.signal.hidden=true
    this.boss.hidden=!boss?.alive
    if(boss?.alive){
      this.boss.firstElementChild!.textContent=f.trial?
        `回聲　${boss.phase===1?'壹':'貳'}　${f.trial.clock} 秒`:
        `${boss.name}　${boss.phase===1?'壹':'貳'}`
      this.fills[0].style.transform=`scaleX(${boss.health/boss.max})`
      this.fills[1].style.transform=`scaleX(${boss.guard/boss.maxGuard})`
    }
    const active=f.danger>0||!!boss?.alive
    el('hud').classList.toggle('battle',active)
    this.vitals.hidden=!active&&f.health>=f.maxHP&&f.shield<=0
    if(!this.vitals.hidden){
      this.fills[2].style.transform=`scaleX(${Math.max(0,f.health/f.maxHP)})`
      this.fills[2].classList.toggle('shielded',f.shield>0)
      this.vitals.lastElementChild!.textContent=(f.shield>0?'護盾　':'')+Math.ceil(f.health)+' / '+f.maxHP
    }
    this.count.hidden=f.hits<2||f.comboTimer<=0
    if(!this.count.hidden)this.count.innerHTML=`<strong>${f.hits}</strong> 連擊`
    if(f.lock?.alive){
      this.focus.hidden=!this.project(this.focus,f.lock.position,f.lock.top*.54)
    }else this.focus.hidden=true
    const key=el('hud').querySelector<HTMLElement>('[data-do=lock]')!
    key.classList.toggle('tracking',!!f.lock)
    key.hidden=!active&&!f.lock&&!f.target(11)
    const label=f.skillTime>0?String(Math.ceil(f.skillTime)):''
    if(this.move.dataset.remain!==label)this.move.dataset.remain=label
    this.move.classList.toggle('charging',f.active==='skill')
    const punch=el('actions').querySelector<HTMLElement>('[data-action=attack]')!
    const ready=f.charge>=chargeReady,full=f.charge>=chargeFull
    this.gauge.hidden=f.charge<.14||!this.project(this.gauge,p,1.12)
    if(!this.gauge.hidden){
      this.stroke.style.strokeDashoffset=String(1-clamp(f.charge/chargeFull))
      this.gauge.classList.toggle('ready',ready)
      this.gauge.classList.toggle('full',full)
    }
    punch.classList.toggle('charged',ready||f.canFinish)
    const mode=f.canFinish?'終結':full?'滿力':ready?'蓄力':''
    if(punch.dataset.remain!==mode)punch.dataset.remain=mode
    this.stack.style.setProperty('--hit',String(clamp(f.red*.78)))
    this.stack.style.setProperty('--slow',String(clamp(f.slowTime*1.68)))
    let n=0
    for(const foe of f.foes) {
      if(foe.boss||!foe.alive||distance(foe.position,p)>10||n>=this.tags.length)continue
      const tag=this.tags[n++]
      tag.hidden=!this.project(tag,foe.position,foe.top+.21)
      const bars=tag.querySelectorAll('i')
      bars[0].style.transform=`scaleX(${foe.health/foe.max})`
      bars[1].style.transform=`scaleX(${foe.guard/foe.maxGuard})`
    }
    while(n<this.tags.length)this.tags[n++].hidden=true
    this.hint.hidden=!active||f.game.here!==0||f.game.book.has('chapter0')||!f.game.saveData.settings.guides||f.tutorial<=0||!!boss
    if(!this.hint.hidden)this.hint.textContent=f.game.input.touch?'連點出拳　長按放開重拳　跳躍中出拳落地重擊':'J 連擊或長按蓄力　空中 J 重擊　Q 天墜拳　F 鎖定'
  }
}
