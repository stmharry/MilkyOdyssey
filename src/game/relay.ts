import { t } from '../i18n/battle.ts'
import * as T from 'three'
import { clamp, distance, mix, turn, type XZ } from '../engine/math.ts'
import type { Motor } from '../engine/physics.ts'
import type { Blow } from './attacks.ts'
import type { MotionEvent } from '../engine/physics.ts'

type Sample={at:T.Vector3;face:number;speed:number;air:number;roll:number;time:number}
type Phase='idle'|'record'|'return'|'wait'|'lost'|'solved'
export type Foot=Pick<Motor,'position'|'facing'|'velocity'|'grounded'|'roll'>
const sample=():Sample=>({at:new T.Vector3(),face:0,speed:0,air:0,roll:0,time:0})

/** One of us has to be standing here a moment ago. Record actual positions
 * in simulation time. A second body replays them in reverse, including the
 * height of real jumps. Waiting in a menu costs no recording time. */
export class Relay {
  private tape:Sample[]=[]
  private clock=0
  private cap=7
  private cursor=0
  private dwell=0
  readonly echo=sample()
  phase:Phase='idle'
  crossing=0
  get visible(){return this.phase==='return'||this.phase==='wait'}
  get recording(){return this.phase==='record'}
  get active(){return this.visible||this.recording}
  get fill(){
    if(this.phase==='record')return 1-this.clock/this.cap
    if(this.phase==='return')return this.clock/this.span
    if(this.phase==='wait')return 1-this.clock/this.hold
    if(this.phase==='solved')return 1
    return 0
  }
  get charge(){return clamp(this.dwell/.91)}
  private get span(){return Math.min(4.5,this.crossing*.86)}
  private get hold(){return this.cap===7?5:12}
  private stamp(m:Foot){
    const s=this.tape[this.cursor]??=sample()
    s.at.copy(m.position);s.face=m.facing;s.roll=m.roll;s.air=m.grounded?0:1
    s.speed=Math.hypot(m.velocity.x,m.velocity.z);s.time=this.clock
    this.cursor++
  }
  private seek(t:number){
    const target=this.echo
    while(this.cursor>0&&this.tape[this.cursor-1].time>t)this.cursor--
    const a=this.tape[Math.max(0,this.cursor-1)],b=this.tape[this.cursor]
    const k=clamp((t-a.time)/Math.max(.0001,b.time-a.time))
    target.at.lerpVectors(a.at,b.at,k)
    target.face=turn(a.face,b.face,k)+Math.PI
    target.speed=mix(a.speed,b.speed,k)
    target.air=mix(a.air,b.air,k);target.roll=mix(a.roll,b.roll,k)
    target.time=t
  }
  start(m:Foot,assisted:boolean){
    this.cap=assisted?15:7;this.clock=this.cursor=this.crossing=this.dwell=0
    this.phase='record'
    this.stamp(m)
  }
  advance(dt:number,m:Foot,goal:XZ){
    if(!this.active)return
    this.clock+=dt
    const onDisk=m.grounded&&distance(goal,m.position)<2.37
    if(this.phase==='record'){
      this.stamp(m)
      if(onDisk){
        this.crossing=Math.max(.05,this.clock)
        this.clock=0;this.cursor--
        this.seek(this.crossing)
        this.phase='return'
      }else if(this.clock>=this.cap||distance(m.position,this.tape[0].at)>25)this.phase='lost'
    }else if(this.phase==='return'){
      this.seek(Math.max(0,this.crossing*(1-this.clock/this.span)))
      if(this.clock>=this.span){
        this.phase='wait';this.clock=0
        this.echo.speed=this.echo.roll=this.echo.air=0
      }
    }else{
      this.dwell=onDisk?this.dwell+dt:0
      if(this.dwell>=.91)this.phase='solved'
      else if(this.clock>=this.hold)this.phase='lost'
    }
  }
}

const actions=['jump','dodge','punch'] as const
const accepts=[
  (a:MotionEvent|Blow)=>a==='jump',
  (a:MotionEvent|Blow)=>a==='roll',
  (a:MotionEvent|Blow)=>a==='jab'||a==='cross'||a==='wheel'||a==='heavy'||a==='air'||a==='rise',
]
/** The challenge gives a full beat of advance warning. Assistance extends
 * the response window. It never synthesizes the player's action. */
export class Duet {
  progress=0
  misses=0
  time=0
  active=false
  assisted=false
  private accepted=false
  get complete(){return this.progress===3}
  get name(){const key=actions[this.progress];return key?t(key):''}
  get window(){return this.assisted?1.9:.94}
  get pulse(){return clamp(this.time/1.2)}
  get ready(){return this.time>=1.2}
  get part(){return clamp((this.time-1.2)/this.window)}
  start(assisted=false){
    this.time=this.misses=this.progress=0
    this.assisted=assisted;this.accepted=false;this.active=true
  }
  match(a:MotionEvent|Blow){
    if(this.active&&this.time>=1.09&&accepts[this.progress](a))this.accepted=true
  }
  advance(dt:number){
    if(!this.active)return
    this.time+=dt
    if(this.accepted||this.time>=1.2+this.window){
      const success=this.accepted
      this.time=0;this.accepted=false
      if(success)this.progress++
      else this.misses++
      if(this.complete||this.misses>=3)this.active=false
      return success?'in':'out'
    }
    if(this.ready&&this.time-dt<1.2)return 'now'
  }
}
