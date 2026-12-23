import {t as tr} from '../i18n/quests.ts'
import { stature } from './stature.ts'
import type { Action } from '../engine/input.ts'
import { Framing } from './framing.ts'
import { articulation } from '../engine/voice.ts'
import * as T from 'three'
import { decay, mix, clamp, heading } from '../engine/math.ts'
import { icon } from '../ui/icons.ts'
import { el } from '../ui/shell.ts'
import type { Adventure } from './adventure.ts'
import { names,type Role } from './roster.ts'

/** A staged scene can introduce other actors without moving the player's
 * real collision body or writing a cinematic pose into the autosave. */
export interface Stage {
  readonly music?:import('../engine/sound/score.ts').Mood
  frame(camera:T.PerspectiveCamera,line:Line,dt:number,age:number,reduced:boolean,framing:Framing):{distance:number;aperture:number}
  dispose():void
}

export type Choice={label:string;reply:Line[];onChoose?:()=>void}
export interface Line {
  who:string
  say:string
  actor?:Role
  silent?:boolean
  shot?:'far'|'speaker'|'hero'|'summit'|'prop'|'boss'|'release'
  beat?:'pillow'|'stream'|'striker'|'plate'|'kneel'|'leash'|'reverse'
  choices?:Choice[]
  // World-space establishing shot, eye, target and vertical field of view.
  view?:[number,number,number,number,number,number,number]
  // A cutaway framed relative to its prop, independent of which side the player approached.
  insert?:[number,number,number,number,number,number,number]
  // Top and bottom of the subject to protect above long captions.
  // Relative to the base of an insert or the target of a wide view.
  detail?:[number,number,number,number]
}
export const line=(actor:Role,say:string,shot?:Line['shot']):Line=>({actor,say,who:names[actor],shot})
export const prose=(who:string,say:string,shot?:Line['shot']):Line=>({who,say,shot})

const sceneKeys:Partial<Record<string,Action>>={
  Escape:'menu',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  Enter:'accept',NumpadEnter:'accept',Space:'accept',KeyE:'accept',KeyJ:'accept',KeyK:'accept',
}

export class Director{
  distance=0
  aperture=0
  box:HTMLElement
  current?:Line
  focus?:T.Object3D
  stage?:Stage
  private pending:Line[]=[]
  private finish?:()=>void
  private age=0
  get shotTime(){return this.age}
  get mouth(){
    const l=this.current
    if(!l||l.silent||l.shot==='far'||l.shot==='summit'||l.shot==='prop'||l.shot==='boss')return 0
    return articulation(this.age,l.actor)
  }
  private anchor=new T.Vector3()
  private center=new T.Vector3()
  private target=new T.Vector3()
  private cam=new T.Vector3()
  private alternate=new T.Vector3()
  private framing:Framing
  private first=true
  private actorHeight=1.2
  constructor(private game:Adventure) {
    this.box=document.createElement('section')
    this.box.id='scene'
    this.framing=new Framing(this.box)
    this.box.setAttribute('aria-live','polite')
    this.box.setAttribute('aria-atomic','true')
    this.box.hidden=true
    el('ui').appendChild(this.box)
    this.box.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest<HTMLElement>('[data-line]')
      if(!button||this.box.hidden||this.age<.078)return
      if(button.dataset.line==='skip')this.skip()
      else this.next(Number(button.dataset.line))
    })
  }
  begin(focus:T.Object3D,lines:Line[],onEnd?:()=>void,height=1.19) {
    if(!lines.length){onEnd?.();return}
    const g=this.game
    this.finish=onEnd;this.pending=[...lines];this.focus=focus
    this.actorHeight=height
    // Do not cut through a lingering splash, shield burst or attack trail
    // when the view moves from behind the player to the speaker's face.
    g.effects.clear();g.trail.clear()
    g.party.story(true)
    g.ui.screen('scene',g.input)
    g.input.menuKey=this.keydown
    el('toast').hidden=true
    this.box.hidden=false
    this.first=true
    g.motor.facing=heading(g.motor.position,focus.position)
    g.hero.root.rotation.y=g.motor.facing
    g.motor.velocity.setScalar(0);g.motor.roll=0
    g.audio.scene(g.here,this.stage?.music??'story')
    this.show(this.pending.shift()!)
  }
  private show(l:Line) {
    const last=this.current
    this.first=this.first||!last||l.actor!==last.actor||l.shot!==last.shot||l.beat!==last.beat
    this.current=l;this.age=0
    const g=this.game
    g.audio.play('page',0,.51)
    if(l.actor&&!l.silent)g.audio.voice(l.actor)
    const text=`<span class="speaker"><bdi>${l.who}</bdi></span><span class="line">${l.say}</span>`
    this.box.innerHTML=`<div class="cinema"></div>
      ${l.choices?'':`<button class="skip" data-line="skip">${tr('skip')} ${icon('arrow')}</button>`}
      <div class="subtitles">
        ${l.choices?`
          <div class="transcript" id="sceneQuestion">${text}</div>
          <div class="replies" role="group" aria-labelledby="sceneQuestion">
            ${l.choices.map((c,i)=>`<button data-line="${i}">${icon('diamond')}<span>${c.label}</span></button>`).join('')}
          </div>`:`
          <button class="transcript" data-line="-1">${text}${icon('diamond')}</button>`}
      </div>`
    this.framing.caption(this.box.querySelector('.subtitles')!)
  }
  // Tab stays native. Queue other keys like pad edges so the browser cannot
  // also click a focused button on Enter or on the release of Space.
  private keydown=(e:KeyboardEvent)=>{
    const key=sceneKeys[e.code]
    if(!key)return
    e.preventDefault()
    if(!e.repeat)this.game.input.tap(key)
  }
  private move(step:number) {
    const buttons=[...this.box.querySelectorAll<HTMLButtonElement>('.replies button')]
    if(!buttons.length){
      const panel=this.box.querySelector<HTMLElement>('.subtitles')!
      panel.scrollTop+=step*panel.clientHeight*.8
      return
    }
    const i=buttons.findIndex(button=>button===document.activeElement)
    const n=buttons.length
    buttons[i<0?(step>0?0:n-1):(i+step+n)%n].focus()
  }
  next(index?:number) {
    if(!this.current)return
    if(this.current.choices){
      if(index===undefined){
        // A generic advance at a new decision only reveals keyboard/pad focus.
        const focused=this.box.querySelector<HTMLButtonElement>('.replies button:focus')
        if(!focused){this.move(1);return}
        index=Number(focused.dataset.line)
      }
      const choice=this.current.choices[index]
      if(!choice)return
      choice.onChoose?.()
      this.pending.unshift(...choice.reply)
    }
    if(this.pending.length)this.show(this.pending.shift()!)
    else this.end()
  }
  private skip() {
    if(!this.current||this.current.choices)return
    const branch=this.pending.findIndex(l=>!!l.choices)
    if(branch>=0){this.pending.splice(0,branch);this.next();return}
    this.end()
  }
  private end() {
    this.stage?.dispose();this.stage=undefined
    this.current=undefined;this.focus=undefined
    this.framing.caption()
    const done=this.finish
    this.finish=undefined
    this.box.hidden=true
    this.game.display.renderer.shadowMap.needsUpdate=true
    this.game.party.story(false)
    this.game.ui.screen('playing',this.game.input)
    done?.()
    if(this.game.ui.mode==='playing')this.game.audio.scene(this.game.here,this.game.fight.music)
    this.game.save();this.game.status()
  }
  tick(dt:number) {
    this.age+=dt
    const h=this.game.input
    if(this.age>.095){
      if(h.pressed('menu'))this.skip()
      else if(h.pressed('accept')||h.pressed('interact')||h.pressed('jump')||h.pressed('attack')){
        if(this.box.querySelector('.skip:focus'))this.skip()
        else this.next()
      }else{
        const move=+(h.pressed('down')||h.pressed('right'))-+(h.pressed('up')||h.pressed('left'))
        if(move)this.move(move)
      }
    }
  }
  frame(dt:number) {
    const g=this.game,c=g.display.camera,hero=g.motor.position,l=this.current,focus=this.focus
    if(!l||!focus)return
    const frame=l.insert??l.view
    if(frame){
      const [x,y,z,a,b,d,fov]=frame
      const shift=g.saveData.settings.reduced?0:(l.insert?.082:.66)*(1-Math.exp(-this.age*.47))
      c.position.set(x-shift,y+shift*.34,z-shift*.77)
      this.center.set(a,b,d)
      if(l.insert){c.position.add(focus.position);this.center.add(focus.position)}
      c.lookAt(this.center)
      c.fov=c.aspect<1.09?Math.min(76,fov+13):fov
      this.distance=c.position.distanceTo(this.center)
      this.aperture=l.insert?.616:.14
      if(l.detail){
        const anchor=l.insert?focus.position:this.center
        this.framing.fit(c,anchor,heading(anchor,c.position),l.detail)
      }
      if(this.first)g.display.renderer.shadowMap.needsUpdate=true
      c.updateProjectionMatrix();c.updateMatrixWorld()
      this.first=false
      return
    }
    if(this.stage&&l.shot!=='summit'){
      if(this.first)g.display.renderer.shadowMap.needsUpdate=true
      const shot=this.stage.frame(c,l,dt,this.age,g.saveData.settings.reduced,this.framing)
      this.distance=shot.distance;this.aperture=shot.aperture
      this.first=false
      return
    }
    const close=l.shot==='hero'||(!l.shot&&l.actor==='frog')
    const summit=l.shot==='summit',wide=l.shot==='far',vista=summit&&!!l.actor
    const portrait=c.aspect<1.12
    const viewSubject=summit?(g.village.watcher?.root??focus):focus
    this.anchor.copy(close?hero:viewSubject.position)
    this.anchor.y+=close?1.61:summit?1.44:this.actorHeight
    const delta=(summit?0:close?g.motor.facing:g.motor.facing+Math.PI)
    const drift=g.saveData.settings.reduced?0:.31*Math.exp(-this.age*.787)
    let dolly=portrait?3.67:clamp(hero.distanceTo(focus.position)*1.457,2.883,3.27)
    const face=!!l.actor&&!wide&&!summit&&l.shot!=='boss'&&l.shot!=='prop'
    const crown=l.actor==='rabbit'?.91:l.actor==='egg'||l.actor==='little'?.56:.69
    if(face)dolly=Math.max(dolly,crown>.7?3.87:crown>.6?3.24:2.9)
    if(g.here&&this.actorHeight>1.6&&!close&&!face)dolly+=.49
    if(close)dolly=3.7
    if(wide)dolly=g.here?7.48:6.36
    if(summit)dolly=vista?10.93:7.15
    if(l.shot==='prop')dolly=3.2
    if(l.shot==='boss')dolly=g.here?11.76:10.35
    // Preserve a close-up of each face. In a group, the size difference
    // is real. Cutting to the mouse only changes the camera distance.
    const size=face&&l.actor?stature[l.actor]:1
    const distance=(dolly+drift)*size
    // On long two-shots orbit the space between both faces. Orbiting
    // just the speaker can put the listener right up against the lens.
    const pair=wide&&g.here>0&&hero.distanceTo(focus.position)>4.32
    if(pair)this.anchor.lerp(this.alternate.copy(hero).setY(hero.y+1.36),.5)
    const side=close?.501:wide?pair?1.1:-.96:l.shot==='prop'||l.shot==='boss'?-.54:l.actor==='fish'?.809:-.788
    let angle=delta+(summit?vista?-.31:-.21:side)
    const dir=this.cam.set(Math.sin(angle),l.shot==='boss'?-.018:summit?vista?.009:-.066:wide?.283:.102,Math.cos(angle)).normalize()
    let length=summit||l.shot==='boss'?distance:g.physics.clearLength(this.anchor,dir,distance)
    if(!summit&&length<distance*(face?.91:.71)){
      const turn=delta-side
      const other=this.alternate.set(Math.sin(turn),.18,Math.cos(turn)).normalize()
      const alt=g.physics.clearLength(this.anchor,other,distance)
      if(alt>length){length=alt;dir.copy(other);angle=turn}
      if(face&&length<dolly*size*.91){
        // In the shop alley and under the posthouse eaves, an otherwise
        // good reverse angle can land entirely inside a wall.
        for(const offset of [-.64,.648,-1.037,1.037]){
          const trial=delta+offset
          other.set(Math.sin(trial),.15,Math.cos(trial)).normalize()
          const reach=g.physics.clearLength(this.anchor,other,distance)
          if(reach>length){length=reach;dir.copy(other);angle=trial}
          if(length>=dolly*size)break
        }
      }
    }
    this.target.copy(this.anchor)
    if(wide&&!pair)this.target.lerp(this.alternate.copy(hero).setY(hero.y+1.05),.427)
    const drop=face?(close?.201:l.actor==='veil'?.476:.149):dolly<3.34&&!l.shot?.165:.273
    this.target.y-=wide?pair?.14:.386:summit?vista?.477:.236:(l.choices?.213:drop)*size
    const prop=l.shot==='prop'||l.shot==='boss'
    const pan=portrait||prop?0:summit?vista?-1.12:-.616:wide?0:(angle>delta?-.274:.271)*size
    this.target.x+=Math.cos(angle)*pan
    this.target.z-=Math.sin(angle)*pan
    this.cam.multiplyScalar(length).add(this.anchor)
    const alpha=this.first||g.saveData.settings.reduced?1:decay(10,dt)
    if(this.first)g.display.renderer.shadowMap.needsUpdate=true
    c.position.lerp(this.cam,alpha)
    this.center.lerp(this.target,alpha)
    c.lookAt(this.center)
    const fov=portrait?wide?62:54:wide?pair?52:46:vista?43:39
    // Widen the lens when a wall or fence brings it closer. Preserve the
    // chin, brows and high ears above the subtitles and below the matte.
    const headroom=face?Math.atan2((l.actor==='veil'?.379:crown)+(l.choices?.213:drop),length/size*.791)*360/Math.PI:0
    c.fov=mix(c.fov,clamp(Math.max(fov,headroom),32,72),alpha)
    if(face&&l.actor)this.framing.face(c,l.actor,this.anchor,delta)
    this.distance=c.position.distanceTo(this.anchor)
    this.aperture=wide||vista?.28:l.shot==='boss'?.22:summit?.73:1
    c.updateProjectionMatrix();c.updateMatrixWorld()
    this.first=false
  }
}
