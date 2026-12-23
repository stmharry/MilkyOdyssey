import {t} from '../i18n/village.ts'
import { stature } from './stature.ts'
import * as T from 'three'
import type { Actor } from '../art/contracts.ts'
import { dropShadow } from '../art/mesh.ts'
import { lampStand } from '../art/river-light.ts'
import { heading, turn, decay, smooth } from '../engine/math.ts'
import type { Adventure } from './adventure.ts'
import type { PointOfInterest } from './locality.ts'
import { lit, present, type Address } from './households.ts'
import { createActor } from './souls.ts'
import { names } from './roster.ts'

export class Neighbour {
  static label(g:Adventure,role:Address['role']){
    if(!present(g.saveData,role))return ''
    const name=names[role]
    return lit(g.saveData,role)?t('talkTo',{name}):t('lightFor',{name})
  }
  actor?:Actor
  lamp?:ReturnType<typeof lampStand>
  private aside=new T.Vector2()
  constructor(readonly home:Address,readonly point:PointOfInterest) {}
  refresh(g:Adventure){
    const {role,x,z,color}=this.home,{root}=this.point
    const s=g.saveData
    root.visible=present(s,role)
    if(!root.visible||g.ui.mode==='title')return
    if(!this.lamp){
      const lamp=this.lamp=lampStand(color)
      const dx=x<0?-.978:.978
      lamp.root.position.set(dx,g.world.land.floor(x+dx,z)-root.position.y,0)
      root.add(lamp.root)
    }
    this.lamp.light(lit(s,role))
  }
  /** Allocate a maximum of one distant visitor per frame when entering
   * town. An invited member leaves the letter stand in their place. */
  animate(g:Adventure,t:number,dt:number,canBuild:boolean){
    const {root}=this.point,{role}=this.home
    if(!root.visible||!this.lamp)return false
    const {display,director,motor}=g
    const here=director.focus===root
    const d=root.position.distanceTo(motor.position)
    const reach=11+display.quality*3
    const stand=this.lamp.root,camera=display.camera.position
    const speaking=here&&director.current?.actor===role
    const lens=heading(root.position,camera)
    // A flower behind an eye looks like a hat. If the stand overlaps
    // the portrait, save the reveal for the cut to the wish itself.
    const overlap=speaking&&Math.abs(stand.position.x*Math.cos(lens))<.84
    stand.visible=!overlap&&(here||!director.stage&&d<reach+5)
    if(stand.visible){
      if(here&&director.current?.insert)this.lamp.light(true)
      this.lamp.flutter(t+root.position.z)
    }
    const remove=here&&(director.current?.insert||director.current?.actor==='frog'&&d<1.76)
    const insideLens=!here&&Math.hypot(root.position.x-camera.x,root.position.z-camera.z)<2.47&&camera.y<root.position.y+3.92
    const visible=here?!remove:!insideLens&&!director.stage&&!g.party.has(role)&&d<reach
    if(!visible){
      if(this.actor)this.actor.root.visible=false
      return false
    }
    const make=!this.actor
    if(!this.actor){
      if(!here&&d>4.2&&!canBuild)return false
      const actor=this.actor=createActor(role)
      const shadow=dropShadow()
      shadow.position.y=.036
      shadow.scale.setScalar(.85)
      actor.root.add(shadow)
      root.add(actor.root)
    }
    const body=this.actor.root
    const enter=!body.visible||make
    body.visible=true
    // Make room beside the stand as a visitor approaches. Pick a side
    // once, away from the flame, and keep both feet on the hillside.
    const dx=motor.position.x-root.position.x,dz=motor.position.z-root.position.z
    if(d>3.84)this.aside.set(0,0)
    else if(this.aside.lengthSq()===0||dx*this.aside.x+dz*this.aside.y>.46*d){
      const sign=dz*stand.position.x>0?-1:1
      this.aside.set(dz*sign,-dx*sign).normalize()
    }
    const reachOut=here?0:1.014*(1-smooth(1.56,3.72,d))
    const ease=enter||here?1:decay(8,dt)
    const a=body.position,lastX=a.x,lastZ=a.z
    a.x+=(this.aside.x*reachOut-a.x)*ease
    a.z+=(this.aside.y*reachOut-a.z)*ease
    const stride=Math.hypot(a.x-lastX,a.z-lastZ)
    if(stride>.00001||here)a.y=g.world.land.floor(root.position.x+a.x,root.position.z+a.z)-root.position.y
    const target=d<7.9?Math.atan2(dx-a.x,dz-a.z):heading(root.position,{x:0,z:5})
    // Keep the conversation directed just off the lens. Long bodies
    // stay in profile and let the head turn, a cup or egg turns whole.
    const cross=speaking?turn(target,lens,1)-target:0
    const split=role==='dog'||role==='cat'
    const glance=speaking?cross*(split?.41:0):.122*Math.sin(t*1.2+root.position.z)
    if(speaking)body.rotation.y=target+cross*(split?.28:role==='tea'?.68:role==='egg'?.77:.49)
    else body.rotation.y=here||enter?target:turn(body.rotation.y,target,decay(5,dt))
    const scale=here?1:1-smooth(reach-2.6,reach,d)
    body.scale.setScalar(stature[role]*scale)
    this.actor.detail?.(!here&&root.position.distanceToSquared(camera)>(8+display.quality*3.8)**2)
    this.actor.animate(dt,{mouth:speaking?director.mouth:0,
      speed:enter||here?0:Math.min(3,stride/Math.max(dt,.001)),look:glance})
    this.actor.conform?.(dt,g.physics)
    return make
  }
}
