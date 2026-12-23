import { t } from '../i18n/prints.ts'
import { onTouchRelease } from '../ui/release.ts'
import * as T from 'three'
import type { Adventure } from '../game/adventure.ts'
import type { ViewSite } from '../game/viewsites.ts'
import { clamp } from '../engine/math.ts'
import { el, round } from '../ui/shell.ts'
import { icon } from '../ui/icons.ts'
import { subjects } from './subjects.ts'
import { bearing, direction, field, lensHeight, sight } from './framing.ts'

type Pointer={x:number;y:number}
const gap=(a:Pointer,b:Pointer)=>Math.hypot(a.x-b.x,a.y-b.y)

/** A separate, temporary camera rig. Simulation and the normal chase rig
 * stay still, including mid-jump, during an exposure. */
export class Finder{
  private original:T.PerspectiveCamera
  private target=new T.Vector3()
  private eye=new T.Vector3()
  private stop=new AbortController()
  private keys=new Set<string>()
  private dirty=true
  private yaw=0
  private pitch=0
  private zoom=1
  private portrait=false
  ready=false
  constructor(private g:Adventure,readonly site?:ViewSite){
    this.original=g.display.camera.clone()
    this.reset()
  }
  private reset(){
    const {g,site:s}=this
    if(s){
      this.eye.set(s.x,g.world.land.floor(s.x,s.z)+lensHeight,s.z)
      this.target.fromArray(s.target)
      const a=bearing(this.eye,this.target)
      this.yaw=a.yaw+(g.here%2?.34:-.34)
      this.pitch=a.pitch+.125
      this.zoom=1.16
    }else{
      this.target.copy(g.motor.position)
      this.target.y+=g.motor.diving?.57:.94
      const a=bearing(this.original.position,this.target)
      this.yaw=a.yaw
      this.pitch=a.pitch
      this.zoom=1
    }
    this.dirty=true
  }
  private lastHelp=''
  private help(){
    const {labels:pad,touch}=this.g.input
    const controls=this.site?t('aimTouch'):t('panTouch')
    this.lastHelp=pad?t('padHelp',{out:pad.partner,in:pad.interact,shoot:pad.jump}):touch?controls:t('keyHelp')
    return this.lastHelp
  }
  mount(){
    const {g,site}=this
    this.stop.abort()
    this.stop=new AbortController()
    const {signal}=this.stop
    this.keys.clear()
    g.ui.screen('paused',g.input)
    const caption=site?site.name:g.place
    const help=this.help()
    g.ui.panel('finder',caption,t('postOffice'),`
      <div id="glass" aria-label="${t('viewfinder')}">
        <div class="gridlines"></div>
        <div class="focalBox"><i></i></div>
        ${site?'<div id="aimStar">'+icon('star')+'</div>':''}
      </div>
      <div class="findTitle"><b>${caption}</b><small>${site?t('numbered',{title:t('postOffice'),n:g.here+1}):t('snapshot')}</small></div>
      <div class="findKeys">
        <button data-do="snap" id="snap" aria-label="${t('shutter')}">${icon('camera')}</button>
        <button data-do="near" aria-label="${t('zoomIn')}">${icon('plus')}</button>
        <button data-do="wide" aria-label="${t('zoomOut')}">${icon('minus')}</button>
      </div>
      <div class="readLens"><strong id="focal"></strong><small id="expose">${help}</small></div>
      <div class="findBack">${round('leaveLens',t('exitCamera'),'close')}</div>
      <div class="findReset">${round('resetLens',t('resetCamera'),'center')}${!site&&g.display.quality>0?round('softLens',t('togglePortrait'),'dew'):''}</div>
    `,'leaveLens')
    // Keep Tab and menu activation available. Movement keys do not move
    // button focus or leak into the first frame after closing the lens.
    const prior=g.input.menuKey
    g.input.menuKey=e=>{
      if(/^(Arrow\w+|Key[WASD]|Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)){
        e.preventDefault();this.keys.add(e.code)
      }else if(e.code==='Space'||e.code==='KeyJ'||e.code==='KeyC'||e.code==='KeyQ'){
        e.preventDefault()
        if(!e.repeat)g.command(e.code==='KeyC'?'resetLens':e.code==='KeyQ'?'softLens':'snap')
      }else if((e.code==='Enter'||e.code==='NumpadEnter')&&!el('overlay').contains(document.activeElement)){
        e.preventDefault();if(!e.repeat)g.command('snap')
      }else prior?.(e)
    }
    window.addEventListener('keyup',e=>this.keys.delete(e.code),{signal})
    const drag=el('glass')
    // A second finger can release the shutter while the first pans.
    onTouchRelease(el('snap'),()=>g.command('snap'))
    const touches=new Map<number,Pointer>()
    window.addEventListener('blur',()=>{this.keys.clear();touches.clear()},{signal})
    drag.addEventListener('pointerdown',e=>{
      if(touches.size>=2)return
      e.preventDefault()
      try{drag.setPointerCapture(e.pointerId)}catch{return}
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
    })
    drag.addEventListener('pointermove',e=>{
      const last=touches.get(e.pointerId)
      if(!last)return
      const point={x:e.clientX,y:e.clientY}
      const other=[...touches.values()].find(v=>v!==last)
      if(other)this.focus(Math.max(12,gap(point,other))/Math.max(12,gap(last,other)))
      else this.pan(point.x-last.x,point.y-last.y)
      touches.set(e.pointerId,point)
    })
    for(const action of ['pointerup','pointercancel','lostpointercapture'])
      drag.addEventListener(action,e=>touches.delete((e as PointerEvent).pointerId))
    drag.addEventListener('wheel',e=>{
      e.preventDefault()
      this.focus(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?14:1),-140,140)*.0023))
    },{passive:false})
    this.render()
  }
  private focus(multiplier:number){
    this.zoom=clamp(this.zoom*multiplier,.7,3)
    this.dirty=true
  }
  private pan(dx:number,dy:number){
    const s=this.g.saveData.settings
    const k=1.17*s.sensitivity/(Math.max(256,Math.min(innerWidth,innerHeight))*this.zoom)
    this.yaw+=dx*k
    this.pitch=clamp(this.pitch+dy*k*(s.invert?-1:1),this.site?-1.28:-.56,1.34)
    this.dirty=true
  }
  command(id:string){
    switch(id){
      case 'wide':this.focus(1/1.23);break
      case 'near':this.focus(1.23);break
      case 'resetLens':this.reset();break
      case 'softLens':if(!this.site){this.portrait=!this.portrait;this.dirty=true}break
      default:return false
    }
    return true
  }
  frame(dt:number){
    const {g}=this,h=g.input,held=(a:string,b:string)=>+(this.keys.has(a)||this.keys.has(b))
    if(!this.site){
      const previous=this.lastHelp,help=this.help()
      if(previous!==help)el('expose').textContent=help
    }
    const x=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA')
    const y=held('ArrowDown','KeyS')-held('ArrowUp','KeyW')
    const z=held('Equal','NumpadAdd')-held('Minus','NumpadSubtract')
    const step=dt*clamp(innerHeight,270,860)*.83
    if(x||y||h.dx||h.dy)this.pan(x*step+h.dx*.71,y*step+h.dy*.71)
    if(z)this.focus(Math.exp(1.17*dt*z))
    if(h.pressed('menu')||h.pressed('dodge')){g.command('leaveLens');return}
    if(h.pressed('center')||h.pressed('attack'))this.reset()
    if(h.pressed('skill'))this.command('softLens')
    if(h.pressed('interact')||h.pressed('up'))this.command('near')
    if(h.pressed('partner')||h.pressed('down'))this.command('wide')
    if(this.dirty||g.display.dirty)this.render()
    if(h.pressed('jump')||h.pressed('accept'))g.command('snap')
  }
  render(shutter=false){
    const {g,site}=this,d=g.display,c=d.camera,time=g.elapsed
    const forward=direction(this.yaw,this.pitch)
    c.fov=field(this.zoom)
    c.updateProjectionMatrix()
    let distance=0
    if(site)c.position.copy(this.eye)
    else{
      const out=forward.clone().negate()
      distance=g.physics.clearLength(this.target,out,4.28,g.motor.diving)
      c.position.copy(this.target).addScaledVector(out,distance)
    }
    c.lookAt(c.position.clone().add(forward))
    c.updateMatrixWorld(true)
    const hide=site?[g.village.get('tripod').root,g.shadow,...g.party.portraitLayers(),g.effects.root,g.trail.root]:[]
    hide.push(g.dew.root)
    const hidden=hide.filter((item):item is T.Object3D=>!!item?.visible)
    let shots:ReturnType<typeof subjects>=[]
    try{
      for(const item of hidden)item.visible=false
      g.world.update(time,g.motor.position,c,d.quality,0,g.motor.position)
      if(!g.motor.diving)g.world.mirror.render(d.renderer,c,d.quality,time)
      d.renderer.shadowMap.needsUpdate=true
      d.draw(distance,this.portrait?.98:0)
      if(shutter&&!site){
        const m=g.motor
        const jumping=g.party.leadId==='frog'&&!m.grounded&&!m.diving&&!m.gliding&&m.airTime>0
        shots=subjects(d.scene,c,jumping?g.party.lead.root:undefined)
      }
    }finally{
      for(const item of hidden)item.visible=true
    }
    this.ready=true
    if(site){
      const a=sight(c,this.target)
      this.ready=a.inside
      if(shutter&&a.inside&&g.here===0&&this.zoom===3)shots.push('photo-fan')
      const star=el('aimStar')
      star.style.left=50+50*a.x+'%'
      star.style.top=50+50*a.y+'%'
      star.classList.toggle('outside',a.edge)
      star.hidden=a.inside
      el('expose').textContent=a.inside?t('framed'):a.edge?t('starOffscreen'):t('starVisible')
    }
    const zoom=this.zoom.toFixed(1)
    el('focal').textContent=this.portrait?t('portraitZoom',{zoom}):zoom+'×'
    el('glass').classList.toggle('framed',!!site&&this.ready)
    el('snap').setAttribute('aria-disabled',String(!this.ready))
    const soft=el('overlay').querySelector('[data-do=softLens]')
    soft?.setAttribute('aria-pressed',String(this.portrait))
    this.dirty=false
    return shots
  }
  detach(){
    this.stop.abort()
    const {g}=this,d=g.display
    d.camera.position.copy(this.original.position)
    d.camera.quaternion.copy(this.original.quaternion)
    d.camera.fov=this.original.fov
    d.camera.updateProjectionMatrix()
    d.camera.updateMatrixWorld(true)
    g.world.update(g.elapsed,g.motor.position,d.camera,d.quality,0,g.motor.position)
    if(!g.motor.diving)g.world.mirror.render(d.renderer,d.camera,d.quality,g.elapsed)
    d.renderer.shadowMap.needsUpdate=true
    d.dirty=true
  }
}
