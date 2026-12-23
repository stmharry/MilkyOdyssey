import * as T from 'three'
import { clamp, decay, mix, TAU } from '../../engine/math.ts'
import { names } from '../../game/roster.ts'
import type { Actor, OtherRole } from '../contracts.ts'
import { MeshBuilder, type Point } from '../mesh.ts'

export const ink = 0x241829, ivory = 0xffedc2, gold = 0xfab547, leather = 0x673d38
export const sides = [-1,1]
const {sin, cos, abs, max} = Math

export function wash(bottom:number, top:number, floor:number, height:number) {
  const low = new T.Color(bottom), high = new T.Color(top), c = new T.Color()
  return (_:number,y:number) => c.copy(low).lerp(high,clamp((y-floor)/height))
}

interface Motion {
  t:number
  punch:number
  run:number
  step:number
  air:number
  action:number
  talk:number
  glide:number
  charge:number
}

/** Every part is sculpted in the same rest space, then attached to a pivot.
 * Even the glints, claws and moving trinkets share one draw. */
export class Rig extends MeshBuilder {
  private joints:T.Bone[] = []
  private origins:Point[] = []
  private motions:((m:Motion)=>void)[] = []
  private root = new T.Group()
  private model = new T.Group()
  body:T.Bone
  head:T.Bone
  private seed:number

  constructor(role:OtherRole, hip:number, neck?:number) {
    super()
    this.root.name = names[role]
    this.seed = Object.keys(names).indexOf(role)*1.41
    if (abs(this.seed%3.98-2.65)<.15) this.seed+=.28
    this.root.add(this.model)
    this.body = this.joint('body',[0,hip,0],this.model)
    this.head = neck ? this.joint('head',[0,neck,0],this.body) : this.body
    this.at(this.body)
  }

  at(bone:T.Bone) {
    const i = this.joints.indexOf(bone)
    this.bind = () => [i]
  }

  joint(name:string, origin:Point, parent:T.Object3D = this.head) {
    const bone = new T.Bone()
    bone.name = name
    bone.position.set(...origin)
    const index = this.joints.indexOf(parent as T.Bone)
    if (index>=0) bone.position.sub(new T.Vector3(...this.origins[index]))
    this.joints.push(bone)
    this.origins.push(origin)
    parent.add(bone)
    this.at(bone)
    return bone
  }

  motion(fn:(m:Motion)=>void) { this.motions.push(fn) }

  ring(p:Point, radius:number, wire:number, color:number, rot:Point=[0,0,0], count=24) {
    const geometry = new T.TorusGeometry(radius,wire,6,count)
    this.append(geometry,p,[1,1,1],color,rot)
    geometry.dispose()
  }

  /** Warm iris rim, a dark pupil and an off-centre catchlight. */
  eyes(x:number, y:number, z:number, radius=.09, rim=ivory, tilt=0, stretch=1.12) {
    for (const s of sides) {
      const cx = s*x
      const lid = this.joint('blink.'+s,[cx,y,z])
      this.oval([cx,y,z],[radius,radius*stretch,radius*.61],rim,[0,s*.19,s*tilt],14)
      const px = cx-s*radius*.06
      const pupil = this.joint('gaze.'+s,[px,y,z+radius*.47],lid)
      this.oval([px,y,z+radius*.47],[radius*.63,radius*stretch*.79,radius*.3],ink,[0,s*.08,s*tilt])
      this.oval([px-radius*.2,y+radius*.31,z+radius*.74],[radius*.16,radius*.18,radius*.09],0xfffdee,undefined,8)
      const rest = pupil.position.x
      this.motion(({t})=>{
        const blink = max(0,1-abs((t%3.98)-2.65)/.105)
        lid.scale.y = 1-.94*blink
        pupil.position.x = rest+radius*.095*sin(t*1.59)
      })
    }
    this.at(this.head)
  }

  mouth(y:number,z:number,width=.073,color=ink) {
    const jaw = this.joint('mouth',[0,y,z])
    this.oval([0,y,z],[width,.015,.022],color)
    this.motion(({talk,action})=>{ jaw.scale.y = 1+3.1*talk+1.5*action })
    this.at(this.head)
  }

  feet(x:number,height:number,color:number,shoe:number,r=.13,z=0) {
    for(const s of sides) {
      const cx = s*x
      const leg = this.joint('leg.'+s,[cx,height,z],this.model)
      const knee:Point = [cx,(height+r)*.5,z]
      this.beam(knee,[cx,height+.063,z],r*.71,color,r*.85,10)
      const calf = this.joint('knee.'+s,knee,leg)
      this.oval(knee,[r*.73,r*.73,r*.73],color,undefined,10)
      this.beam([cx,r,z],knee,r*.67,color,r*.71,10)
      const foot = this.joint('boot.'+s,[cx,.83*r,z],calf)
      this.oval([cx,.83*r,z+.46*r],[r,.83*r,r*1.43],shoe,[0,s*.16,0],14)
      this.pillar([cx,r*1.52,z],r*.88,r*.98,r*.46,shoe)
      this.motion(({run,step,air,charge})=>{
        const lift = max(0,s*sin(step))
        const bend = 1.08*lift*run+.65*air+.84*charge
        const stride = -s*.81*run*cos(step)-air*(.21+s*.62)
        leg.rotation.set(stride-bend*.56,0,s*(air*.22+charge*.23))
        calf.rotation.x = bend
        const shorten = (height-r)*(1-cos(stride))
        leg.position.y = height+.074*lift*run-.8*shorten*run-.03*charge
        foot.rotation.x = -stride*.78-bend*.26
      })
    }
    this.at(this.body)
  }

  /** Returns the wrist with its batch active for props and paws. */
  arm(s:number, shoulder:Point, wrist:Point, width:number, sleeve:number, paw:number) {
    const arm = this.joint('arm.'+s,shoulder,this.body)
    const elbow:Point = [mix(shoulder[0],wrist[0],.55),mix(shoulder[1],wrist[1],.5),
      mix(shoulder[2],wrist[2],.36)]
    this.beam(shoulder,elbow,width,sleeve,width*.86,10)
    this.oval(shoulder,[width,width*1.1,width],sleeve)
    const fore = this.joint('elbow.'+s,elbow,arm)
    this.oval(elbow,[width*.87,width*.87,width*.87],sleeve,undefined,10)
    this.beam(elbow,wrist,width*.86,sleeve,width*.72,10)
    const hand = this.joint('hand.'+s,wrist,fore)
    this.oval(wrist,[width*.99,width*1.08,width*1.06],paw)
    this.motion(({t,run,step,air,glide,talk,action,charge,punch})=>{
      const reach = action*(s*punch<0 ? .32 : 1)
      const swing = s*.68*cos(step)*run
      arm.rotation.set(swing-.13-talk*(.36+.2*sin(t*7+s))-reach*1.31+.55*charge,
        s*.24*reach,s*(.08+.06*sin(t*2+s)+.49*air+.68*glide+.21*charge))
      fore.rotation.x = -(.45*run+.49*talk+.29*charge)*(1-reach)
      hand.rotation.x = -.76*(arm.rotation.x+fore.rotation.x)
      hand.scale.setScalar(1+.14*reach)
    })
    return hand
  }

  finish(roughness=.62):Actor {
    const mat = new T.MeshStandardMaterial({vertexColors:true,roughness})
    const mesh = new T.SkinnedMesh(this.geometry(),mat)
    mesh.name = this.root.name
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    this.model.add(mesh)
    this.model.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(this.joints))
    const {body,head,model,root,motions} = this
    const hip = body.position.y, split = body!==head
    let t=this.seed, step=0, runSpeed=0, air=0, lean=0
    const actor:Actor = {root,animate(dt,pose){
      t+=dt
      const {speed=0,stance,roll=0,slam=0,charge=0,hurt=0,punch=0,swing=0,look=0}=pose
      const action = max(abs(punch),abs(swing),slam)
      const glide = +(stance==='glide'), stun = +(stance==='stun')
      runSpeed = mix(runSpeed,clamp(speed/5.8),decay(14,dt))
      air = mix(air,pose.air??0,decay(17,dt))
      lean = mix(lean,stance==='ponder'?1:stance==='proud'?-.72:0,decay(6,dt))
      const run = runSpeed*(1-air)
      step += dt*(5+9*run)*clamp(run*6)
      const breath = sin(2.68*t)
      const talk = pose.mouth ?? (stance==='talk' ? .55+.44*sin(t*15) : 0)
      const duck = .13*charge+.12*slam+.13*stun
      const bob = .016*breath+.11*run*sin(step)**2+.03*talk
      body.position.y = hip+bob-duck
      const nod = .04*breath+.19*lean+.24*stun+.07*talk
      const turn = .07*sin(t*.86)+look
      body.rotation.set(.16*run+.19*air+.27*charge+.13*action-.15*hurt+(split?0:nod),
        -.18*run*cos(step)+.31*punch-.7*swing+(split?0:turn),
        .06*run*sin(step)+.029*sin(1.7*t)+.08*lean)
      if(split) head.rotation.set(nod-.12*run,turn,.045*sin(2*t)-.14*lean)
      const dodge=sin(Math.PI*roll)
      model.rotation.x = TAU*roll
      model.scale.set(1+.18*dodge,1-.36*dodge,1+.12*dodge)
      model.position.y = .95*(1-cos(TAU*roll))*model.scale.y+.07*dodge
      const motion = {t,punch,run,step,air,action,talk,glide,charge}
      for(const move of motions) move(motion)
      mat.emissive.set(0xff7836).multiplyScalar(hurt)
    }}
    actor.animate(0,{})
    return actor
  }
}
