import * as T from 'three'
import { clamp, decay, mix, smooth, turn } from './math.ts'
import type { Collision, Motor } from './physics.ts'
import { StrikeView, type StrikeFrame } from './strike-view.ts'

const homePitch=.139, homeZoom=7.36
const orbitSamples=[.16,.32,.48,.64,.80,1]
export class Chase {
  yaw=0
  pitch=homePitch
  zoom=homeZoom
  crown=0
  focus=new T.Vector3()
  direction=new T.Vector3()
  distance=homeZoom
  shake=0
  private strike=new StrikeView()
  private fov=51
  private lift=0
  private probe=new T.Vector3()
  private previousYaw=0
  private foresight=new T.Vector3()
  private turning=0
  private initialized=false
  private startPos=new T.Vector3()
  private startView=new T.Quaternion()
  private startFov=0
  private blend=1
  private lead=0
  private clearance=0
  private sightlines=new Map<T.Object3D,{height:number,radius:number,host:boolean,moving:boolean}>()
  constructor(readonly view:T.PerspectiveCamera){}
  get opening(){return this.blend}
  get companionYaw(){return this.strike.yaw??this.yaw}
  get companionStep(){return this.strike.amount}
  cover(pos:T.Vector3,t:number) {
    // Match the title layout even in a nearly square split-screen window.
    const portrait=this.view.aspect<=1
    this.view.fov=portrait?56:45.5
    this.view.updateProjectionMatrix()
    const d=(portrait?6.32:4.99)+Math.sin(t*.19)*.049
    // Leave the new leader's tail room during the opening pullback.
    const margin=.17*(1-smooth(1,1.26,this.view.aspect))
    const offset=portrait ? -.043 : Math.min(3.041,this.view.aspect*1.17)-margin
    const yaw=(portrait?-.21:-.183)+.011*Math.sin(t*.161)
    this.view.position.set(pos.x-offset+Math.sin(yaw)*d,pos.y+(portrait?1.39:1.41),pos.z+Math.cos(yaw)*d)
    this.view.lookAt(pos.x-offset,pos.y+(portrait?1.579:1.202),pos.z)
    this.initialized=false
  }
  /** The opening pullback is interrupted immediately by orbit and never
   * interpolates across scenery when continuing from an existing save. */
  enter(){
    this.startPos.copy(this.view.position);this.startView.copy(this.view.quaternion)
    this.startFov=this.view.fov;this.blend=0
  }
  reset(yaw=0) {this.strike.reset();this.yaw=yaw;this.pitch=homePitch;this.initialized=false;this.blend=1;this.lift=this.lead=this.clearance=this.turning=0}
  /** Short props need a line of sight to the waist as well as the focus.
   * Ease over the prop without changing the player's chosen orbit. */
  lookPast(node:T.Object3D,height:number,radius:number,host=false,moving=false) {
    this.sightlines.set(node,{height,radius,host,moving})
  }
  forget(node:T.Object3D){this.sightlines.delete(node)}
  // The lens itself can be a metre above the path while a convex bank
  // hides both legs. Fit a second sightline to the ankle. Keep a deliberate
  // skyward drag available and leave the requested pitch untouched.
  private bank(p:T.Vector3,tilt:number,physics:Collision) {
    if(tilt>=.39||tilt<=-.31||this.zoom<3.4)return 0
    const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw)
    const span=Math.min(this.zoom*.81,5.4)
    const focus=mix(1.32,1.99,smooth(3.28,6.6,this.zoom))
    let grade=-1
    for(let r=.74;r<span;r=r*1.52+.113){
      const ground=physics.land.floor(p.x+sx*r,p.z+sz*r)
      grade=Math.max(grade,(ground-p.y-.049)/r)
    }
    const low=clamp(Math.atan(grade-(focus-.12)/this.zoom),-.31,.39)
    return Math.max(low-tilt,0)*smooth(-.31,-.042,tilt)
  }
  private foreground(p:T.Vector3,tilt:number,yaw=this.yaw) {
    let offset=0
    const sx=Math.sin(yaw),sz=Math.cos(yaw)
    const limit=this.zoom*Math.cos(tilt)
    for(const [obj,{height,radius,host,moving}] of this.sightlines){
      if(!obj.visible)continue
      const dx=obj.position.x-p.x,dz=obj.position.z-p.z
      const depth=dx*sx+dz*sz
      if(host&&depth<-.6&&depth>-4.72&&tilt>-.02){
        // Let a visitor's face come into view above the leader's shoulder
        // on a straight approach. Preserve deliberate high and low orbits.
        const side=Math.abs(dx*sz-dz*sx)
        const ease=smooth(.6,1.32,-depth)*(1-smooth(2.24,4.72,-depth))*(1-smooth(.39,1.59,side))
        const lift=Math.atan2(p.y-obj.position.y+2.37-height,Math.max(1.49,-depth))
        offset=Math.max(offset,(clamp(lift,.265,.373)-tilt)*ease)
      }
      if(depth<(moving?-.79:.18)||depth>limit+radius)continue
      const side=Math.abs(dx*sz-dz*sx)
      if(moving){
        // Let the player orbit behind a large attacker. The line of
        // sight needs to clear the shoulder facing the player, not the
        // centre of the model. This never turns the movement axes.
        if(side>radius+1.28)continue
        const shoulder=depth-radius*.73
        const top=obj.position.y+height-p.y-1.12
        const amount=smooth(-.79,1.38,depth)*(1-smooth(.69*radius,radius+1.28,side))
        const angle=clamp(Math.atan2(top,Math.max(.52,shoulder)),0,1.315)
        offset=Math.max(offset,(angle-tilt)*amount)
        continue
      }
      if(side>radius+1.07)continue
      const weight=smooth(.18,.85,depth)*(1-smooth(radius*.55,radius+.94,side))
      // A resident's dialogue anchor is at eye level. When the same
      // character walks between the lens and the leader, make room for
      // the full crown, from the rooster's comb to the rabbit's ears.
      const crown=host?(height>2.85?.23:1.105):0
      const y=obj.position.y+height+crown+.21-p.y-.94-.96*depth/Math.max(.4,limit)
      // The well and the stall have overhanging eaves. Lift above the
      // near roof edge while passing them instead of aiming past the post.
      const roof=height>3.2
      const edge=roof?depth-.86*radius:depth
      const angle=clamp(Math.atan2(roof?y+.51:y,Math.max(.89,edge)),0,roof?1.182:.823)
      offset=Math.max(offset,(angle-tilt)*weight)
    }
    return offset
  }
  orbit(dx:number,dy:number) {
    this.yaw-=dx
    this.pitch=clamp(this.pitch+dy,-.32,1.155)
    if(Math.abs(dx)+Math.abs(dy)>.002){this.blend=1;this.strike.release()}
  }
  // The camera can cross a slim trunk in less time than the usual lift
  // takes. Start the arc as it enters the shoulder of the shot, including
  // the first frame after a saved journey is resumed beside a tree.
  private trunkLift(p:T.Vector3,physics:Collision,tilt:number){
    const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw)
    const reach=Math.min(this.zoom,5.2)
    let lift=0
    for(const t of physics.trunks??[]){
      const x=t.x-p.x,z=t.z-p.z,radius=t.width/2
      const d2=x*x+z*z,limit=reach+radius+.33
      if(d2>=limit*limit||p.y+1.2>=t.y+t.height/2)continue
      const front=x*sin+z*cos,side=Math.abs(x*cos-z*sin)-radius
      const weight=smooth(-.53,.59,front)*(1-smooth(.24,2.2,side))
      if(weight<=0)continue
      const gap=Math.sqrt(d2)-radius-.33
      const pitch=Math.acos(clamp(gap/reach))
      // Blend the extra elevation, keeping a low requested angle intact
      // when the last tree falls behind the shot.
      lift=Math.max(lift,(Math.min(pitch,1.539)-tilt)*weight*smooth(0,.2,pitch))
    }
    return lift
  }
  private ray(tilt:number,out=this.direction,yaw=this.yaw){
    const horiz=Math.cos(tilt)
    return out.set(Math.sin(yaw)*horiz,Math.sin(tilt),Math.cos(yaw)*horiz)
  }
  follow(dt:number,hero:Motor,physics:Collision,lock?:T.Vector3,reduced=false,boss=false,shot?:StrikeFrame) {
    const p=hero.position
    if(!shot||reduced||hero.diving)this.strike.reset()
    if(hero.diving&&p.y<physics.land.water-1.63){
      this.focus.set(p.x,p.y+1.04,p.z)
      const rise=physics.land.water-.21-this.focus.y
      const length=Math.min(this.zoom,5.48)
      const tilt=clamp(this.pitch,-.34,Math.min(.67,Math.atan2(rise,length)))
      const ray=this.ray(tilt)
      const clear=physics.clearLength(this.focus,ray,length,true)
      this.distance=Math.min(clear,mix(this.distance,clear,decay(9,dt)))
      this.view.position.copy(this.focus).addScaledVector(ray,this.distance)
      this.view.lookAt(this.focus)
      this.view.fov=this.fov=mix(this.fov,57+11*(1-smooth(1.25,4.1,this.distance)),decay(12,dt))
      this.view.updateProjectionMatrix()
      this.previousYaw=this.yaw;this.initialized=true
      return
    }
    const d=lock?Math.hypot(p.x-lock.x,p.z-lock.z):0
    if(lock)this.yaw=turn(this.yaw,Math.atan2(p.x-lock.x,p.z-lock.z),decay(7.5,dt))
    const lastTilt=Math.asin(clamp(this.direction.y,-1,1))
    const motion=this.initialized?this.yaw-this.previousYaw:0
    this.previousYaw=this.yaw
    const speed=Math.atan2(Math.sin(motion),Math.cos(motion))/Math.max(.007,dt)
    this.turning=mix(this.turning,clamp(speed,-3.6,3.6),decay(27,dt))
    const ahead=clamp(this.turning*.323,-1.04,1.04)
    const preferred=lock?clamp(.275+(p.y-lock.y)*.061,.065,.56):this.pitch
    const bank=!lock&&hero.grounded&&!hero.diving?this.bank(p,preferred,physics):0
    const shift=Math.max(bank,this.foreground(p,preferred),this.foreground(p,preferred,this.yaw+ahead*.55))
    this.clearance=this.initialized?mix(this.clearance,shift,decay(shift>this.clearance?13:5,dt)):shift
    // A fast vertical drag can replace the same angle that the camera
    // already added to look over a roof. Never add both offsets in full.
    this.clearance=Math.min(this.clearance,Math.max(0,1.315-preferred))
    const tilt=preferred+this.clearance
    const weight=lock?Math.min(.29,1.8/Math.max(d,1)):0
    this.lead=mix(this.lead,!lock&&hero.grounded&&!reduced?clamp(hero.speed*.067,0,.4):0,decay(5,dt))
    const horizon=mix(1.99,1.39,smooth(.16,.78,tilt))
    const center=boss?2.03:lock?1.48:mix(1.32,horizon,smooth(3.28,6.6,this.zoom))
    // Tall actors need room at both ends of the near-zoom range. Keep
    // the long landscape shot unchanged and pull back only near the crown.
    const desiredY=p.y+Math.max(center,this.crown*.512)
    const easeY=hero.grounded?17:10
    this.focus.y=this.initialized?mix(this.focus.y,desiredY,decay(easeY,dt)):desiredY
    this.focus.x=mix(p.x,lock?.x??p.x,weight)
    this.focus.z=mix(p.z,lock?.z??p.z,weight)
    // Ease out the running lead before the lens sweep starts against a
    // wall. Once its origin overlaps, even a vertical cast reports no room.
    if(this.lead>.001){
      const forward=this.probe.set(-Math.sin(this.yaw),0,-Math.cos(this.yaw))
      const room=physics.solidLength(this.focus,forward,1.45)
      this.focus.addScaledVector(forward,this.lead*smooth(0,1.45,room))
    }
    const framing=Math.max(0,this.crown*1.364-this.zoom)
    const ideal=this.zoom+framing+(lock?weight*d-.49:0)+(boss?1.26:0)
    let distance=physics.clearLength(this.focus,this.ray(tilt),ideal)
    // Begin the rise as a corner approaches the view, then check the
    // actual line of sight. Keep this independent of the player's heading.
    const look=Math.abs(ahead)>.018
    let azimuth=this.yaw,anticipated=ideal,approach=ideal
    if(look){
      // A narrow trunk can sit between two clear headings. Use the same
      // arc for lifting the lens as for drawing it closer to the party.
      for(const arc of orbitSamples){
        const heading=this.yaw+arc*ahead
        const room=physics.clearLength(this.focus,this.ray(tilt,this.foresight,heading),ideal)
        if(room<anticipated){anticipated=room;azimuth=heading}
        approach=Math.min(approach,room+arc*3.65)
      }
    }
    // A sideways roll can bring a trunk into the shot before the first
    // stick turn. Probe both edges in case the orbit immediately reverses.
    const moving=!lock&&hero.speed>1
    const flank=moving&&(look||Math.abs(hero.velocity.x*Math.cos(this.yaw)-hero.velocity.z*Math.sin(this.yaw))>2)
    if(flank){
      for(const side of [-.52,.52]){
        const room=physics.solidLength(this.focus,this.ray(tilt,this.foresight,this.yaw+side),ideal)
        if(room<anticipated){anticipated=room;azimuth=this.yaw+side}
      }
    }
    const near=Math.min(distance,anticipated)
    if(distance<=anticipated)azimuth=this.yaw
    let lift=0
    // Look down into tight alleys. Keep free orbit in the horizontal plane,
    // and select the shallowest ray that uncovers both the feet and the path.
    const minimum=lock?ideal*.81:flank?Math.min(5.88,ideal*.82):Math.min(4.14,ideal*.76)
    if(near<minimum){
      let best=near
      for(const pitch of [.39,.61,.87,1.115,1.34,1.481,1.539]){
        if(pitch<tilt+.04)continue
        const candidate=physics.clearLength(this.focus,this.ray(pitch,this.probe,azimuth),ideal)
        if(candidate>best+.26){best=candidate;lift=pitch-tilt}
        if(candidate>=minimum+.77)break
      }
    }
    // A grazing cast sees the trunk beside a strafing hero. Don't
    // crane up through the forks unless the orbit really turns into it.
    const grazing=flank&&!look&&distance>=minimum
    if(grazing&&tilt+lift>1.4)lift=Math.min(lift,.63)
    const tree=!lock&&hero.grounded&&(!moving||look)?this.trunkLift(p,physics,tilt):0
    const riseFloor=Math.min(tree,this.lift+dt*5.65)
    lift=Math.max(lift,tree)
    const eased=mix(this.lift,lift,decay(lift>this.lift?6.6:4.61,dt))
    const rise=smooth(1.187,1.32,lift)
    // An edge probe can change in a single tick during a sideways dodge.
    const next=grazing?Math.min(eased,this.lift+dt*5.8)
      :lift>this.lift?mix(eased,Math.min(lift,this.lift+dt*4.56),rise):eased
    this.lift=clamp(this.initialized?next:lift,Math.max(0,riseFloor),Math.max(0,1.539-tilt))
    if(this.lift>.003) {
      distance=physics.clearLength(this.focus,this.ray(tilt+this.lift),ideal)
    }
    // A sudden turn beside a tall wall can outrun the forecast. Recover
    // the shortest usable view before attempting to ease back down.
    if(distance<2.13){
      for(const angle of [1.115,1.34,1.449,1.481,1.515,1.539]){
        if(angle<tilt+this.lift)continue
        const reach=physics.clearLength(this.focus,this.ray(angle,this.probe),ideal)
        if(reach>distance+.03){
          distance=reach
          this.lift=angle-tilt
          this.direction.copy(this.probe)
        }
        if(reach>=2.13)break
      }
    }
    if(look&&tilt+this.lift<lastTilt&&distance<this.distance-.31){
      // Avoid descending through an eave that the previous view just
      // cleared. The orbit continues while the camera waits above it.
      const prior=clamp(lastTilt-tilt,0,1.539-tilt)
      const length=physics.clearLength(this.focus,this.ray(tilt+prior,this.probe),ideal)
      if(length>distance+.27){
        this.lift=prior
        this.direction.copy(this.probe)
        distance=length
      }
    }
    const blocked=distance
    if(look&&this.lift>.003){
      // Only a change of elevation invalidates the first sweep.
      approach=ideal
      for(const arc of orbitSamples){
        const ray=this.ray(tilt+this.lift*(1-.23*arc),this.foresight,this.yaw+arc*ahead)
        const clearance=physics.clearLength(this.focus,ray,ideal)
        approach=Math.min(approach,clearance+arc*3.65)
      }
    }
    distance=Math.min(distance,Math.max(2.2,approach))
    if(flank&&anticipated<minimum){
      // Ease inward while rising. Give back the full distance as soon
      // as the elevated ray clears the approaching obstacle.
      const ray=this.ray(tilt+this.lift,this.foresight,azimuth)
      distance=Math.min(distance,Math.max(minimum,physics.solidLength(this.focus,ray,ideal)))
    }
    const planned=distance<this.distance?Math.max(distance,this.distance-23*dt):mix(this.distance,distance,decay(7,dt))
    this.distance=this.initialized?Math.min(blocked,planned):distance
    // Widen the view over the shoulder instead of intersecting the character.
    const close=1-smooth(1.18,4.36,this.distance)
    this.view.position.copy(this.focus).addScaledVector(this.direction,this.distance)
    this.shake=Math.max(0,this.shake-dt*.6)
    if(!reduced&&this.shake>0){
      this.view.position.x+=Math.sin(this.shake*337)*this.shake
      this.view.position.y+=Math.sin(this.shake*177)*this.shake
    }
    this.view.lookAt(this.focus)
    const wide=this.view.aspect<1?62:51
    const goal=wide+close*14+(reduced?0:Math.min(hero.speed*.26,2.3)+Math.sin(hero.roll*Math.PI)*3)
    this.fov=this.initialized?mix(this.fov,goal,decay(7,dt)):goal
    this.view.fov=this.fov
    // Contact with a trunk can halve the boom length in one tick. Keep a
    // minimum height in view at the focus plane for the two actors. The
    // easing on the boom restores the lens as it clears the obstruction.
    const reach=Math.min(5.5,this.zoom)
    if(!lock&&this.distance<reach){
      const half=Math.tan(wide*Math.PI/360)*reach
      const fov=Math.atan2(half,this.distance)*360/Math.PI
      this.view.fov=Math.max(this.fov,Math.min(70,fov))
    }
    if(this.blend<1&&!reduced&&!lock){
      this.blend=clamp(this.blend+dt*(hero.speed>1.6?2.92:.95))
      const a=1-smooth(0,1,this.blend)
      this.view.position.lerp(this.startPos,a)
      this.view.position.y+=Math.sin(a*Math.PI)*.33
      this.view.quaternion.slerp(this.startView,a)
      this.view.fov=mix(this.view.fov,this.startFov,a)
    }else this.blend=1
    if(shot&&!reduced&&!hero.diving&&this.blend===1)this.strike.apply(this.view,this.focus,p,physics,shot,dt,this.shake)
    this.view.updateProjectionMatrix();this.view.updateMatrixWorld(true)
    this.initialized=true
  }
}
