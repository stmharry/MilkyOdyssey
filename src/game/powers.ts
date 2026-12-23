import * as T from 'three'
import { knot } from '../art/ritual.ts'
import { distance } from '../engine/math.ts'
import type { Party } from './party.ts'

/** Abilities that outlive a cast. All timers use simulation time and stop
 * in menus. Their world anchors are discarded on restart and at gates. */
export class Powers {
  private trap?:ReturnType<typeof knot>
  private trigger=0
  private force=1
  constructor(private party:Party){}
  get g(){return this.party.g}
  clear(){
    if(this.trap)this.trap.root.visible=false
    this.trigger=0
  }
  mine(strength:number){
    const g=this.g
    if(!this.trap){
      this.trap=knot()
      g.display.scene.add(this.trap.root)
    }
    const p=this.trap.root.position.copy(g.motor.position)
    p.y=g.world.land.floor(p.x,p.z)
    this.trap.root.visible=true
    this.trap.ring.set(0)
    this.force=strength
    this.trigger=12
    g.audio.play('charge',0,.78,.7)
    g.effects.burst('dust',p,0,1,0xbfc56b)
  }
  spring(at:T.Vector3,strength=1){
    const g=this.g
    for(const e of g.fight.foes){
      if(!e.alive||distance(e.position,at)>4.66+e.radius*.5)continue
      this.party.strike(at,e,29*strength,46)
      if(!e.boss)e.interrupt(1.86)
      e.poison=4.5
    }
    g.effects.burst('slam',at,0,1.45,0xc2ff6e)
    g.effects.burst('petals',at,0,1.34,0xe5e976)
    g.audio.play('slam',0,.94,.8)
  }
  step(dt:number){
    if(!this.trap||this.trigger<=0)return
    this.trigger-=dt
    const p=this.trap.root.position
    this.trap.ring.set((12-this.trigger)*3)
    if(this.trigger>11.65)return
    if(this.trigger<=0||this.g.fight.foes.some(e=>e.alive&&distance(e.position,p)<2.2+.65*e.radius)){
      this.trap.root.visible=false
      this.trigger=0
      this.spring(p,this.force)
    }
  }
  animate(_dt:number,playing:boolean){
    if(playing&&this.trap?.root.visible)this.trap.update(this.g.elapsed)
  }
}
