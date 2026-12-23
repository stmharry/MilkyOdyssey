import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import type { Land, Wall } from '../world/valley.ts'
import { clamp, decay, mix, turn, type XZ } from './math.ts'

const up = new T.Vector3(0,1,0), identity = {x:0,y:0,z:0,w:1}
const waist=.98
let ready:Promise<void>
export function initPhysics(){ return ready??=R.init() }
export class Collision {
  world=new R.World({x:0,y:-24,z:0})
  body:R.RigidBody
  shape:R.Collider
  controller:R.KinematicCharacterController
  lens=new R.Ball(.22)
  readonly trunks:Wall[]
  private companion=new R.Ball(.392)
  private start=new T.Vector3()
  private shift=new T.Vector3()
  constructor(readonly land:Land,walls:Wall[]){
    this.trunks=walls.filter(w=>w.trunk)
    this.world.timestep=1/60
    for(const w of walls)this.add(w)
    this.body=this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    this.shape=this.world.createCollider(R.ColliderDesc.capsule(.54,.423),this.body)
    this.controller=this.world.createCharacterController(.018)
    this.controller.setSlideEnabled(true)
    this.controller.setMaxSlopeClimbAngle(Math.PI*.34)
    this.world.step()
  }
  add(w:Wall) {
    const desc=w.round ? R.ColliderDesc.cylinder(w.height*.5,w.width*.5) :
      R.ColliderDesc.cuboid(w.width*.5,w.height*.5,w.depth*.5)
    desc.setTranslation(w.x,w.y,w.z)
    if(w.yaw)desc.setRotation(new T.Quaternion().setFromAxisAngle(up,w.yaw))
    return this.world.createCollider(desc)
  }
  /** Scenery can move between releases. Only displace a saved position if
   * the player's capsule now overlaps a fixed obstacle. */
  resume(at:XZ):XZ {
    const open=(x:number,z:number)=>Math.hypot(x,z)<=this.land.limit &&
      !this.world.intersectionWithShape({x,y:this.land.floor(x,z)+waist,z},identity,
        this.shape.shape,R.QueryFilterFlags.ONLY_FIXED)
    if(open(at.x,at.z))return at
    for(let ring=1;ring<=20;ring++)for(let i=0;i<8*ring;i++){
      const angle=i*Math.PI/(4*ring)
      const x=at.x+.3*ring*Math.sin(angle),z=at.z+.3*ring*Math.cos(angle)
      if(open(x,z))return {x,z}
    }
    return this.land.spawn
  }
  warp(pos:T.Vector3){
    this.body.setTranslation({x:pos.x,y:pos.y+waist,z:pos.z},true)
    this.world.step()
  }
  // Sweep against actual scenery with Rapier. Sample the same continuous
  // height function as the visuals for terrain, bridge and wading surfaces.
  move(pos:T.Vector3,delta:T.Vector3,grounded:boolean,submerged=false) {
    this.controller.computeColliderMovement(this.shape,delta)
    const d=this.controller.computedMovement()
    const x=pos.x+d.x,z=pos.z+d.z
    const k=Math.min(1,this.land.limit/Math.max(.0001,Math.hypot(x,z)))
    const floor=submerged?this.land.ground(x*k,z*k)+.21:this.land.floor(x*k,z*k)
    const destination=pos.y+d.y
    const hitCeiling=delta.y>0 && d.y<delta.y-.0005
    const onGround=destination<=floor || grounded && destination-floor<.245 && delta.y<=0
    pos.set(x*k,onGround?floor:destination,z*k)
    this.body.setNextKinematicTranslation({x:pos.x,y:pos.y+waist,z:pos.z})
    this.world.step()
    return {onGround,hitCeiling}
  }
  // Keep the companion's feet on the same side of low walls as their
  // previous step, even while their jump animation rises over the rail.
  // Sweeping the actual displacement also protects the arc between two
  // perfectly safe shoulders when the leader runs directly at a tree.
  guideCompanion(previous:T.Vector3,next:T.Vector3,lead:T.Vector3){
    const pos=this.start.copy(previous)
    pos.y=this.land.floor(pos.x,pos.z)+.49
    const delta=this.shift.subVectors(next,pos)
    delta.y=0
    for(let i=0;i<2;i++){
      const length=delta.length()
      if(length<.0001)break
      delta.divideScalar(length)
      const hit=this.world.castShape(pos,identity,delta,this.companion,.016,length,false,R.QueryFilterFlags.ONLY_FIXED)
      if(!hit){pos.addScaledVector(delta,length);break}
      const moved=Math.max(0,hit.time_of_impact-.004)
      pos.addScaledVector(delta,moved)
      const {x,z}=hit.normal1
      const normal=Math.hypot(x,z)
      if(normal<.001)break
      const tx=-z/normal,tz=x/normal
      let along=delta.x*tx+delta.z*tz
      const dx=lead.x-pos.x,dz=lead.z-pos.z
      const offset=dx*tx+dz*tz
      // If the arc runs into the wrong face of a corner, slide back
      // towards the leading actor until there's room to turn again.
      const gap=Math.hypot(dx,dz)
      if(gap>1.84&&Math.abs(offset)>.03)along=Math.sign(offset)
      else if(gap<1.33&&Math.abs(offset)>.01)along=-Math.sign(offset)
      const lift=gap>1.84||gap<1.33?.23:.01
      // A long frame may leave more sideways travel than is needed to
      // separate the pair. Stop pushing away once back at shoulder range.
      const slide=gap<1.33?Math.min(length-moved,1.65-gap):length-moved
      delta.set(tx*along+x*lift,0,tz*along+z*lift).multiplyScalar(slide/Math.hypot(1,lift))
    }
    next.x=pos.x;next.z=pos.z
  }
  solidLength(from:T.Vector3,ray:T.Vector3,max:number){
    const hit=this.world.castShape(from,identity,ray,this.lens,.024,max,true,R.QueryFilterFlags.ONLY_FIXED)
    return hit?Math.max(0,hit.time_of_impact-.08):max
  }
  clearLength(from:T.Vector3,ray:T.Vector3,max:number,below=false) {
    let length=Math.min(max,Math.max(.64,this.solidLength(from,ray,max)))
    for(let i=.56;i<=length;i+=.29){
      const x=from.x+ray.x*i,y=from.y+ray.y*i,z=from.z+ray.z*i
      const low=below?this.land.ground(x,z):Math.max(this.land.floor(x,z),this.land.water)
      if(y<low+.24||below&&y>this.land.water-.116){
        length=Math.max(.6,i-.25);break
      }
    }
    return length
  }
  dispose(){this.world.free()}
}

export interface Movement {
  x:number
  z:number
  jump:boolean
  jumpHeld:boolean
  dodge:boolean
  speed:number
  canGlide?:boolean
  doubleJump?:boolean
  rapid?:boolean
  face?:number
  freeze?:boolean
}
export type FootContact='step'|'land'
export type MotionEvent = 'roll'|'jump'|'land'|'step'|'splash'|'boundary'
export class Motor {
  position=new T.Vector3()
  velocity=new T.Vector3()
  impulse=new T.Vector3()
  delta=new T.Vector3()
  grounded=true
  gliding=false
  diving=false
  private finKick=0
  facing=Math.PI
  coyote=.1
  airTime=0
  roll=0
  dodgeCooldown=0
  wet=false
  step=0
  boundaryTimer=0
  private jumpBuffer=0
  private dodgeBuffer=0
  private jumpedTwice=false
  private dodgeDir=new T.Vector3()
  constructor(public physics:Collision,readonly emit:(e:MotionEvent,contact?:FootContact)=>void) {
    this.reset(physics.land.spawn)
  }
  reset(at:XZ,face=Math.PI) {
    this.position.set(at.x,this.physics.land.floor(at.x,at.z),at.z)
    this.velocity.setScalar(0);this.impulse.setScalar(0)
    this.physics.warp(this.position)
    this.facing=face
    this.grounded=true;this.gliding=this.jumpedTwice=this.diving=false;this.finKick=0
    this.coyote=.106;this.airTime=this.roll=this.dodgeCooldown=this.jumpBuffer=this.dodgeBuffer=this.step=0
    this.wet=this.position.y<=this.physics.land.water+.035
  }
  get speed(){return Math.hypot(this.velocity.x,this.velocity.z)}
  get invulnerable(){return this.roll>0 && this.roll<.695}
  push(angle:number,strength:number){this.impulse.set(Math.sin(angle)*strength,0,Math.cos(angle)*strength)}
  get depth(){
    const land=this.physics.land
    return land.water-land.ground(this.position.x,this.position.z)
  }
  plunge(){
    if(this.depth<2.72||!this.wet)return false
    this.diving=true;this.gliding=this.grounded=false
    this.roll=this.jumpBuffer=this.dodgeBuffer=this.finKick=0
    this.impulse.setScalar(0);this.velocity.y=-4.46
    this.emit('splash')
    return true
  }
  surface(){
    if(!this.diving)return
    this.reset(this.position,this.facing)
    this.emit('splash')
  }
  private swim(dt:number,m:Movement){
    const gain=m.freeze?0:Math.min(1,Math.hypot(m.x,m.z))
    if(gain>.08)this.facing=turn(this.facing,Math.atan2(m.x,m.z),decay(8.4,dt))
    if(m.dodge&&this.dodgeCooldown<=0&&!m.freeze){
      this.dodgeCooldown=.744;this.finKick=.32
      this.emit('roll')
    }
    this.finKick=Math.max(0,this.finKick-dt)
    this.roll=this.finKick>0?1-this.finKick/.32:0
    const speed=this.finKick>0?11.6:5.76*gain
    const t=decay(gain>0?8.74:13,dt)
    this.velocity.x=mix(this.velocity.x,speed*Math.sin(this.facing),t)
    this.velocity.z=mix(this.velocity.z,speed*Math.cos(this.facing),t)
    this.velocity.y=mix(this.velocity.y,m.jumpHeld?7.1:-4.15,decay(8,dt))
    this.delta.copy(this.velocity).multiplyScalar(dt)
    this.physics.move(this.position,this.delta,false,true)
    if(this.depth<2.36||this.position.y>=this.physics.land.water-.55&&this.velocity.y>0)this.surface()
  }
  update(dt:number,m:Movement){
    this.dodgeCooldown=Math.max(0,this.dodgeCooldown-dt)
    if(this.diving){this.swim(dt,m);return}
    this.coyote=this.grounded?.105:Math.max(0,this.coyote-dt)
    this.jumpBuffer=m.jump?.14:Math.max(0,this.jumpBuffer-dt)
    this.dodgeBuffer=m.dodge?.12:Math.max(0,this.dodgeBuffer-dt)
    const gain=Math.min(1,Math.hypot(m.x,m.z))
    const desiredYaw=gain>.06?Math.atan2(m.x,m.z):this.facing
    if(this.dodgeBuffer>0 && this.dodgeCooldown<=0 && !m.freeze && !this.roll){
      this.roll=.001;this.dodgeCooldown=m.rapid?.465:.707;this.dodgeBuffer=0
      this.dodgeDir.set(Math.sin(desiredYaw),0,Math.cos(desiredYaw))
      this.facing=desiredYaw;this.emit('roll')
    }
    if(this.jumpBuffer>0 && !m.freeze && (!this.roll||this.roll>.77) && (this.coyote>0 || (m.doubleJump&&!this.jumpedTwice))){
      this.jumpedTwice=this.coyote<=0
      this.velocity.y=this.jumpedTwice?8.95:9.95
      this.grounded=false;this.coyote=this.jumpBuffer=this.roll=0
      this.emit('jump')
    }
    this.gliding=!!(m.canGlide&&!this.grounded&&this.velocity.y<0&&m.jumpHeld&&!m.freeze)
    const max=m.speed*(this.wet?.72:1)
    const factor=decay(this.grounded ? (gain<.06?27:17):9,dt)
    this.velocity.x=mix(this.velocity.x,m.freeze?0:m.x*max,factor)
    this.velocity.z=mix(this.velocity.z,m.freeze?0:m.z*max,factor)
    this.velocity.y=Math.max(this.gliding?-1.65:-24,this.velocity.y-(m.jumpHeld&&this.velocity.y>0?22:30)*dt)
    this.delta.copy(this.velocity)
    if(this.roll){
      const dash=(m.rapid?17.8:15.6)*(1-.78*this.roll*this.roll)
      this.delta.x=this.dodgeDir.x*dash
      this.delta.z=this.dodgeDir.z*dash
      this.roll+=dt/(m.rapid?.312:.39)
      if(this.roll>=1)this.roll=0
    } else {
      this.facing=turn(this.facing,m.face??desiredYaw,decay(21,dt))
    }
    this.delta.add(this.impulse).multiplyScalar(dt)
    this.impulse.multiplyScalar(Math.exp(-9.5*dt))
    const beforeX=this.position.x,beforeZ=this.position.z
    const {onGround,hitCeiling}=this.physics.move(this.position,this.delta,this.grounded)
    this.wet=this.position.y<=this.physics.land.water+.045
    if(onGround){
      if(!this.grounded&&this.airTime>.119){
        this.step=0
        this.emit(this.wet?'splash':'land','land')
      }else if(!this.roll){
        // Count travelled distance after collision and never spend roll
        // distance as a step. A wall shouldn't produce a marching rhythm.
        this.step+=Math.hypot(this.position.x-beforeX,this.position.z-beforeZ)
        if(this.step>1.46){
          this.step-=1.46
          this.emit(this.wet?'splash':'step','step')
        }
      }
      this.velocity.y=0;this.airTime=0;this.jumpedTwice=false
    }else{
      if(hitCeiling)this.velocity.y=Math.min(this.velocity.y,0)
      this.airTime+=dt
    }
    this.grounded=onGround
    this.boundaryTimer-=dt
    if(this.boundaryTimer<=0 && gain>.5 && Math.hypot(this.position.x,this.position.z)>this.physics.land.limit-.04){
      this.emit('boundary');this.boundaryTimer=6
    }
  }
}
