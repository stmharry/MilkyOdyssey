import { t } from '../i18n/battle.ts'
import { live } from '../i18n/core.ts'
import * as T from 'three'
import { Warning } from '../art/battle.ts'
import type { Enemy } from './enemy.ts'
import { attacks, evadeWindow, inside, type Strike, type Zone } from './attacks.ts'
import type { XZ } from '../engine/math.ts'

export const counsels=live(()=>[
  t('bellTip'),
  t('owlTip'),
  t('scorpionTip'),
  t('jellyfishTip'),
  t('yakTip'),
  t('orchidTip'),
  t('clockTip')
])

/** Geometry of a second, independently dodgeable hit. Freeze the
 * coordinates when the first strike is released. No tracking afterwards. */
export function response(i:number,origin:XZ,p:XZ,yaw:number,first:Zone,previous?:Zone):Zone{
  const strike=(base:Strike,name:()=>string,radius:number,depth:number,air=false):Strike=>({
    ...base,get name(){return name()},radius,depth,air,wind:1.2,power:14,active:0,
  })
  switch(i){
    case 1:return {origin:{...p},yaw,strike:strike(attacks.seal,()=>t('grab'),2.47,0)}
    case 2:{
      const side=yaw+Math.PI/2
      return {origin:{x:p.x-6*Math.sin(side),z:p.z-6*Math.cos(side)},yaw:side,
        strike:strike(attacks.bolt,()=>t('sunbeam'),1.22,12)}
    }
    case 3:return {origin:{...origin},yaw,strike:strike(attacks.nova,()=>t('waterRing'),8.18,3.47,true)}
    case 4:return {origin:{...origin},yaw,strike:strike(attacks.hook,()=>t('snowCrack'),7.87,1.03,true)}
    case 5:return {origin:{...p},yaw,strike:strike(attacks.nova,()=>t('pollenRing'),6.38,2.31)}
    case 6:{
      const from=previous??first
      return {origin:{...from.origin},yaw:from.yaw,strike:strike(from.strike,()=>t('repeat',{move:from.strike.name}),
        from.strike.radius,from.strike.depth,from.strike.air)}
    }
    default:throw new RangeError('No second voice here')
  }
}

export class Refrain{
  readonly sign=new Warning(true)
  private work?:Zone
  private prior?:Zone
  private left=0
  private duration=0
  get zone(){return this.work}
  get remaining(){return this.left}
  get span(){return this.duration}
  get pending(){return !!this.work}
  constructor(private boss:Enemy){boss.root.add(this.sign.mesh)}
  start(at:T.Vector3){
    const b=this.boss,f=b.fight,g=f.game
    this.work=response(g.here,b.position,at,b.yaw,b.zone,this.prior)
    this.prior=b.zone
    this.duration=this.left=this.work.strike.wind*(b.phase===1?1:.89)
    this.sign.draw(this.work,g.world.land)
    f.soundAt('windEcho',b.position,.97,b.phase===2?1.04:.97)
  }
  clear(){
    this.work=undefined
    this.sign.mesh.visible=false
  }
  dodge(p:XZ=this.boss.fight.game.motor.position,altitude=this.boss.fight.altitude){
    const f=this.boss.fight
    if(!this.work||this.left>=evadeWindow||!inside(this.work,p,altitude))return false
    this.clear()
    f.perfect()
    return true
  }
  step(dt:number){
    if(!this.work)return
    const b=this.boss,f=b.fight,g=f.game,z=this.work
    this.left-=dt
    this.sign.update(1-Math.max(0,this.left)/this.duration)
    if(this.left>0)return
    this.clear()
    const {x,z:depth}=z.origin
    const point=new T.Vector3(x,g.world.land.floor(x,depth),depth)
    g.effects.burst(z.strike.shape==='lane'?'shock':'bell',point,z.yaw,Math.min(z.strike.radius*.53,3.5),0xf3cb67)
    f.soundAt('bell',point,.7,1.37)
    if(inside(z,g.motor.position,f.altitude))f.hurt(b,z.strike.power)
  }
}
