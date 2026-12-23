import { evadeWindow, inside, type Zone } from './attacks.ts'
import type { Combat } from './combat.ts'
import type { Enemy } from './enemy.ts'

/** The next active footprint underfoot, sampled on the same fixed clock as
 * the hit. A player may step in and out of it many times before impact. */
export class Incoming {
  source?:Enemy
  zone?:Zone
  remaining=Infinity
  span=0
  ready=false
  private heard=new WeakSet<Zone>()

  clear(){
    this.source=this.zone=undefined
    this.remaining=Infinity
    this.span=0
    this.ready=false
  }
  update(f:Combat){
    this.clear()
    const g=f.game,m=g.motor
    if(f.timeLock>0||f.stopped>0||f.slowTime>0)return
    for(const foe of f.foes){
      const echo=foe.refrain?.zone?foe.refrain:undefined
      const zone=echo?.zone??foe.wind
      if(!zone)continue
      const left=echo?.remaining??foe.delay
      if(left<=0||left>=this.remaining||!inside(zone,m.position,f.altitude))continue
      this.zone=zone
      this.source=foe
      this.remaining=left
      this.span=echo?.span??foe.duration
    }
    if(!this.zone||this.remaining>=evadeWindow||m.dodgeCooldown>0||m.roll>0||m.diving||
      f.active==='finish'||g.party.fusion.active||g.party.powers.moving)return
    this.ready=true
    if(!this.heard.has(this.zone)){
      this.heard.add(this.zone)
      g.audio.play('evade',0,.93)
    }
  }
}
