import { t as text } from '../i18n/battle.ts'
import { stature } from './stature.ts'
import * as T from 'three'
import { stoppedDial } from '../art/still.ts'
import { spirit, tonic } from '../art/elixir.ts'
import type { Actor } from '../art/contracts.ts'
import type { Role } from './roster.ts'
import { createActor, souls } from './souls.ts'
import { disposeTree } from '../art/mesh.ts'
import { screenWall } from '../art/veil.ts'
import { knot } from '../art/ritual.ts'
import { Lariat } from '../art/lariat.ts'
import type { Enemy } from './enemy.ts'
import { clamp, distance, heading, smooth, turn, decay } from '../engine/math.ts'
import type { Party } from './party.ts'

/** Abilities that outlive a cast. All timers use simulation time and stop
 * in menus. Their world anchors are discarded on restart and at gates. */
export interface Ascent {
  base:T.Vector3
  phase:number
  advance:(dt:number)=>boolean
}
interface Rush {
  age:number
  span:number
  force:number
  cat:boolean
  prey?:Enemy
}
export class Powers {
  climb?:Ascent
  private rush?:Rush
  private timepiece?:ReturnType<typeof stoppedDial>
  private span=0
  private shade?:Actor
  private borrowed?:Role
  private echoes=0
  private cloud?:ReturnType<typeof tonic>
  private mist=0
  private mixTime=0
  private radius=4.94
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
    this.trigger=this.life=this.echoes=this.mist=0
    this.g.fight.lure=undefined
    this.g.fight.timeLock=0
    if(this.timepiece)this.timepiece.root.visible=false
    if(this.cloud)this.cloud.root.visible=false
    if(this.shade)this.shade.root.visible=false
    if(this.curtain)this.curtain.root.visible=false
    this.stopMotion()
  }
  get moving(){return !!this.pull||this.spin>0||!!this.climb||!!this.rush}
  get darting(){return !!this.rush}
  get swinging(){return !!this.pull}
  get arc(){
    const p=this.pull
    return p?.complete&&!this.g.saveData.settings.reduced?1.09*Math.sin(Math.PI*p.time/p.duration)**2:0
  }
  get rolling(){return this.spin>0}
  get rotation(){return (this.spinClock*3.36)%1}
  stopMotion(){
    this.pull=this.climb=this.rush=undefined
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
  dash(yaw:number,strength:number,cat:boolean,prey?:Enemy){
    this.stopMotion()
    const g=this.g,m=g.motor,p=m.position
    m.roll=0;m.velocity.setScalar(0);m.impulse.setScalar(0)
    this.from.copy(p)
    if(cat&&prey){
      // The cat crosses the opponent and turns to face its back. Scenery
      // still blocks the sweep, so a missed strike can't pass through stone.
      this.to.copy(prey.position)
      const r=prey.radius+1.23
      this.to.x-=r*Math.sin(prey.yaw)
      this.to.z-=r*Math.cos(prey.yaw)
    }else{
      const r=cat?4.8:prey?Math.min(8.67,2.36+distance(p,prey.position)):8.67
      this.to.set(p.x+Math.sin(yaw)*r,p.y,p.z+Math.cos(yaw)*r)
    }
    this.to.y=Math.max(this.to.y,g.world.land.floor(this.to.x,this.to.z))
    m.facing=heading(p,this.to)
    this.rush={age:0,span:cat?.287:.38,force:strength,cat,prey}
    g.fight.immune=Math.max(g.fight.immune,cat?.87:.53)
    g.effects.burst(cat?'vanish':'jump',p,yaw,1.13,cat?0xc0acff:0xffc6b0)
    g.audio.play('dash',0,1,cat?.76:1.31)
  }
  private sprint(dt:number,r:Rush){
    const g=this.g,m=g.motor,p=m.position
    const tick=Math.floor(r.age*19)
    r.age+=dt
    const u=clamp(r.age/r.span)
    const t=1-(1-u)**1.51
    const step=this.stepGoal.lerpVectors(this.from,this.to,t)
    step.y+=(r.cat?.76:.29)*Math.sin(u*Math.PI)
    step.sub(p).clampLength(0,.98)
    m.grounded=m.physics.move(p,step,false).onGround
    m.velocity.copy(step).multiplyScalar(1/dt)
    if(tick!==Math.floor(r.age*19)){
      g.effects.burst(r.cat?'slash':'dodge',p,m.facing,.57,r.cat?0xb4abff:0xffc5a5)
    }
    if(!r.cat)for(const e of g.fight.foes){
      if(!e.alive||this.knocked.has(e)||distance(e.position,p)>e.radius+1.63||Math.abs(e.position.y-p.y)>2.56)continue
      this.party.strike(p,e,32*r.force,52)
      this.knocked.add(e)
    }
    if(u<1)return
    this.stopMotion()
    m.velocity.setScalar(0)
    if(r.cat){
      const e=r.prey
      if(e?.alive&&distance(p,e.position)<e.radius+2.65&&Math.abs(e.position.y-p.y)<2.52){
        m.facing=heading(p,e.position)
        const behind=Math.cos(heading(e.position,p)-e.yaw)<-.23
        this.party.strike(p,e,(behind?57:33)*r.force,behind?75:39)
        if(behind){
          g.fight.signal(text('ambush',{skill:souls.cat.skill}),1.13)
          if(!e.boss)e.interrupt(1.26)
        }
      }
      g.effects.burst('slash',p,m.facing,1.4,0xb7a2ff)
      g.audio.play('punch',0,.79,1.24)
    }else{
      m.dodgeCooldown=0
      g.effects.burst('landing',p,m.facing,.88,0xffdaa3)
    }
  }
  move(dt:number,x:number,z:number){
    const g=this.g,m=g.motor,f=g.fight
    if(this.climb){
      if(!this.climb.advance(dt))this.climb=undefined
      return true
    }
    if(this.rush){this.sprint(dt,this.rush);return true}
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
  still(duration:number){
    const g=this.g,f=g.fight
    if(!this.timepiece){
      this.timepiece=stoppedDial()
      g.display.scene.add(this.timepiece.root)
    }
    this.span=f.timeLock=Math.max(duration,f.timeLock)
    f.primeCounter(this.span+.79)
    g.effects.burst('perfect',g.motor.position,g.motor.facing,1.36,0xa8faff)
    g.audio.play('perfect',.06,1,.64)
    g.audio.play('bell',0,1.08,.67)
  }
  decoy(at:T.Vector3,seconds:number){
    const g=this.g
    if(!this.shade||this.borrowed!==this.party.leadId){
      if(this.shade)disposeTree(this.shade.root)
      this.borrowed=this.party.leadId
      this.shade=spirit(createActor(this.borrowed))
      g.display.scene.add(this.shade.root)
    }
    const echo=this.shade.root
    echo.position.copy(at)
    echo.position.y=g.world.land.floor(at.x,at.z)
    echo.rotation.y=g.motor.facing
    this.echoes=seconds
    echo.visible=true
    g.fight.lure=echo.position
    g.effects.burst('vanish',at,g.motor.facing,.92,0x86f3fe)
    g.audio.play('page',0,.92,.74)
  }
  brew(at:T.Vector3,seconds:number,radius=4.94){
    const g=this.g
    if(!this.cloud){
      this.cloud=tonic()
      g.display.scene.add(this.cloud.root)
    }
    this.cloud.root.position.copy(at)
    this.cloud.root.position.y=g.world.land.floor(at.x,at.z)
    this.cloud.root.visible=true
    this.mist=seconds;this.mixTime=0;this.radius=radius
    g.effects.burst('heal',at,0,1.47,0x7fff9d)
    g.audio.play('heal',0,.97,.73)
  }
  get elixir(){return this.mist>0?this.cloud?.root.position:undefined}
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
    const g=this.g,f=g.fight
    if(this.shade&&this.echoes>0){
      this.echoes-=dt
      if(this.echoes<=0||f.lure!==this.shade.root.position){
        this.shade.root.visible=false
        if(f.lure===this.shade.root.position){
          g.effects.burst('vanish',f.lure,0,1.17,0xb6f3ef)
          f.lure=undefined
        }
        this.echoes=0
      }
    }
    if(this.mist>0&&this.cloud){
      this.mist-=dt;this.mixTime-=dt
      const at=this.cloud.root.position
      if(this.mixTime<=0){
        this.mixTime=.76
        for(const foe of f.foes)if(foe.alive&&distance(foe.position,at)<=this.radius+foe.radius*.61){
          foe.poison=Math.max(foe.poison,2.26)
        }
        if(distance(g.motor.position,at)<=this.radius&&f.health<f.maxHP){
          const hp=f.health
          f.health=Math.min(f.maxHP,hp+Math.ceil(f.maxHP*.068))
          f.float(g.motor.position,text('heal',{amount:Math.ceil(f.health-hp)}),'nature')
        }
      }
    }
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
  animate(dt:number,playing:boolean){
    if(this.timepiece){
      const g=this.g,t=this.timepiece
      t.root.visible=playing&&g.fight.timeLock>0
      if(t.root.visible){
        t.root.position.copy(g.motor.position)
        t.frame(g.elapsed,g.fight.timeLock,this.span)
      }
    }
    if(this.shade){
      this.shade.root.visible=playing&&this.echoes>0
      if(this.shade.root.visible){
        const t=this.g.elapsed
        this.shade.animate(dt,{stance:'proud',mouth:.22,punch:Math.max(0,Math.sin(3.25*t))*.54})
        this.shade.root.scale.setScalar(stature[this.borrowed!]*smooth(0,.32,this.echoes))
      }
    }
    if(this.cloud){
      this.cloud.root.visible=playing&&this.mist>0
      if(this.cloud.root.visible)this.cloud.update(this.g.elapsed,this.mist,this.radius)
    }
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
