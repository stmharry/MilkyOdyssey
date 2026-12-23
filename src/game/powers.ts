import * as T from 'three'
import { screenWall } from '../art/veil.ts'
import { knot } from '../art/ritual.ts'
import { Lariat } from '../art/lariat.ts'
import type { Enemy } from './enemy.ts'
import { clamp, distance, heading, smooth, turn, decay } from '../engine/math.ts'
import type { Party } from './party.ts'

/** Abilities that outlive a cast. All timers use simulation time and stop
 * in menus. Their world anchors are discarded on restart and at gates. */
export class Powers {
  private curtain?:ReturnType<typeof screenWall>
  private life=0
  private silk?:Lariat
  private pull?:{time:number;duration:number;strength:number;combat:boolean;complete?:(arrived:boolean)=>void}
  private anchor=new T.Vector3()
  private from=new T.Vector3()
  private to=new T.Vector3()
  private stepGoal=new T.Vector3()
  private spin=0
  private spinStrength=1
  private spinYaw=0
  private spinClock=0
  private knocked=new Set<Enemy>()
  private trap?:ReturnType<typeof knot>
  private trigger=0
  private force=1
  constructor(private party:Party){}
  get g(){return this.party.g}
  clear(){
    if(this.trap)this.trap.root.visible=false
    this.trigger=this.life=0
    if(this.curtain)this.curtain.root.visible=false
    this.stopMotion()
  }
  get moving(){return !!this.pull||this.spin>0}
  get swinging(){return !!this.pull}
  get arc(){
    const p=this.pull
    return p?.complete&&!this.g.saveData.settings.reduced?1.09*Math.sin(Math.PI*p.time/p.duration)**2:0
  }
  get rolling(){return this.spin>0}
  get rotation(){return (this.spinClock*3.36)%1}
  stopMotion(){
    this.pull=undefined
    this.spin=this.spinClock=0
    this.knocked.clear()
    if(this.silk)this.silk.root.visible=false
  }
  hook(destination:T.Vector3,strength:number,foe?:Enemy,complete?:(arrived:boolean)=>void){
    const g=this.g,m=g.motor
    this.stopMotion()
    if(!this.silk){
      this.silk=new Lariat()
      g.display.scene.add(this.silk.root)
    }
    const yaw=heading(m.position,destination)
    this.from.copy(m.position)
    this.to.copy(destination)
    if(foe){
      const offset=Math.min(foe.radius+1.1,distance(this.from,this.to))
      this.to.x-=Math.sin(yaw)*offset
      this.to.z-=Math.cos(yaw)*offset
    }
    this.to.y=g.world.land.floor(this.to.x,this.to.z)
    this.anchor.copy(destination)
    this.anchor.y+=foe?foe.top*.72:complete?2.86:1.22
    const duration=complete?1.21:.46+distance(m.position,this.to)*.025
    this.pull={time:0,duration,strength,combat:!complete,complete}
    m.roll=0;m.velocity.setScalar(0);m.impulse.setScalar(0);m.facing=yaw
    g.fight.immune=Math.max(g.fight.immune,duration+.18)
    g.effects.burst('grapple',this.anchor,yaw,1.2,0xffe692)
    g.audio.play('dash',0,.9,1.28)
  }
  roll(yaw:number,strength:number,seconds=.87){
    this.stopMotion()
    this.spin=seconds
    this.spinYaw=yaw
    this.spinStrength=strength
    this.g.motor.roll=0
    this.g.effects.burst('dust',this.g.motor.position,yaw,1.27)
    this.g.audio.play('dash',0,.9,.72)
  }
  move(dt:number,x:number,z:number){
    const g=this.g,m=g.motor,f=g.fight
    const tether=this.pull
    if(tether){
      tether.time+=dt
      const u=clamp((tether.time-.144)/(tether.duration-.144))
      const t=smooth(0,1,u)
      const goal=this.stepGoal.lerpVectors(this.from,this.to,t)
      goal.y+=(tether.combat?1.44:3.52)*4*t*(1-t)
      const step=goal.sub(m.position)
      // Sweep every centimetre against the same capsule as a normal jump.
      // Cap lateral catch-up so a column doesn't cause a teleport on release.
      step.clampLength(0,.52)
      m.grounded=m.physics.move(m.position,step,false).onGround
      m.velocity.copy(step).multiplyScalar(1/dt)
      if(t>=1){
        m.velocity.setScalar(0)
        const arrived=m.position.distanceTo(this.to)<1.52
        this.stopMotion()
        g.effects.burst('slam',m.position,m.facing,1.31,0xfda591)
        g.audio.play('heavy')
        if(tether.combat){
          for(const e of f.foes)if(e.alive&&distance(e.position,m.position)<3.85+e.radius)
            this.party.strike(m.position,e,43*tether.strength,59)
        }
        tether.complete?.(arrived)
      }
      return true
    }
    if(this.spin>0){
      const hold=Math.hypot(x,z)
      if(hold>.1)this.spinYaw=turn(this.spinYaw,Math.atan2(x,z),decay(6.5,dt))
      this.spinClock+=dt
      this.spin-=dt
      const sprint=9.8+hold*3.6
      m.update(dt,{x:Math.sin(this.spinYaw),z:Math.cos(this.spinYaw),speed:sprint,
        jump:false,jumpHeld:false,dodge:false,face:this.spinYaw})
      if(~~(this.spinClock*10)!==~~((this.spinClock-dt)*10))g.effects.burst('dust',m.position,m.facing,.45)
      if(this.spinStrength>0)for(const e of f.foes){
        if(e.alive&&!this.knocked.has(e)&&distance(e.position,m.position)<1.51+e.radius){
          this.party.strike(m.position,e,41*this.spinStrength,63)
          this.knocked.add(e)
        }
      }
      if(this.spin<=0)this.stopMotion()
      return true
    }
    return false
  }
  get shielding(){return this.life>0}
  wall(yaw:number){
    const g=this.g
    if(!this.curtain){
      this.curtain=screenWall()
      g.display.scene.add(this.curtain.root)
    }
    const w=this.curtain.root
    w.position.copy(g.motor.position)
    w.position.x+=Math.sin(yaw)*1.62;w.position.z+=Math.cos(yaw)*1.62
    w.rotation.y=yaw
    w.visible=true;this.life=5.6
  }
  repel(e:Enemy){
    if(!this.curtain||this.life<=0||!e.alive||e.boss)return
    const w=this.curtain.root,s=Math.sin(w.rotation.y),c=Math.cos(w.rotation.y)
    const x=e.position.x-w.position.x,z=e.position.z-w.position.z
    if(Math.abs(x*c-z*s)>2.72+e.radius*.24)return
    const depth=x*s+z*c
    if(Math.abs(depth)>e.radius+.22)return
    // Newly cast walls sweep the near side clean.
    const shift=(this.life>5.12||depth>0?1:-1)*(e.radius+.236)-depth
    e.position.x+=s*shift;e.position.z+=c*shift
    e.slow=Math.max(e.slow,.51)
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
    if(this.life>0)this.life=Math.max(0,this.life-dt)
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
    if(this.curtain){
      this.curtain.root.visible=playing&&this.life>0
      if(this.curtain.root.visible)this.curtain.update(this.g.elapsed,this.life)
    }
    if(this.silk){
      if(playing&&this.pull)this.silk.draw(this.g.motor.position,this.anchor,this.pull.time,this.g.motor.facing)
      else this.silk.root.visible=false
    }
    if(playing&&this.trap?.root.visible)this.trap.update(this.g.elapsed)
  }
}
