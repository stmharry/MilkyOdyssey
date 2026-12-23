import * as T from 'three'
import { clamp, decay, mix, smooth, TAU } from '../../engine/math.ts'
import { MeshBuilder, type Point } from '../mesh.ts'
import type { EnemyArt, EnemyPose } from '../contracts.ts'

export const gold = 0xf5b451, bronze = 0x99502f, jade = 0x21b69c, mint = 0x95ffdb
export const ink = 0x20213b, ivory = 0xffedbc, red = 0xeb5440
export const sides = [-1,1]
export const { sin, cos, PI } = Math
export type Limb = [x:number, y:number, z:number, radius:number]

/** Sweep a brush with varying radius, transporting the cross section through bends. */
export function stroke(b:MeshBuilder, path:Limb[], color:number, tip=color, width=1, facets=9) {
  const curve = new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)))
  const rows = (path.length-1)*3
  const frames = curve.computeFrenetFrames(rows,false)
  const start = new T.Color(color), end = new T.Color(tip), paint = new T.Color()
  const p = new T.Vector3()
  b.rings(rows, facets, (v,u,a)=>{
    const row = Math.round(v*rows)
    if (u===0) curve.getPointAt(v,p)
    const f = v*(path.length-1), i = Math.min(path.length-2,Math.floor(f))
    const radius = Math.max(.001,mix(path[i][3],path[i+1][3],f-i))
    const n = frames.normals[row], h = frames.binormals[row]
    const x = radius*cos(a)*width, y = radius*sin(a)
    return [p.x+n.x*x+h.x*y,p.y+n.y*x+h.y*y,p.z+n.z*x+h.z*y]
  },(_x,_y,_z,v)=>paint.copy(start).lerp(end,smooth(.26,.93,v)))
}

export function hoop(b:MeshBuilder, p:Point, r:number, tube:number, paint:number,
  rot:Point=[0,0,0], arc=TAU, segments=24) {
  // Separate partial arcs are used by the shattered dial.
  const start = b.positions.length/3
  const q = new T.Quaternion().setFromEuler(new T.Euler(...rot,'YXZ'))
  const point = new T.Vector3()
  for (let j=0;j<=segments;j++) {
    const a = j*arc/segments
    for (let i=0;i<6;i++) {
      const t = TAU*i/6, d = r+tube*cos(t)
      point.set(d*cos(a),d*sin(a),tube*sin(t)).applyQuaternion(q)
      b.vertex(p[0]+point.x,p[1]+point.y,p[2]+point.z,paint)
      if (j) {
        const k = start+(j-1)*6, m = k+i, l = k+(i+1)%6
        b.quad(m,m+6,l+6,l)
      }
    }
  }
}

export function bud(b:MeshBuilder, pos:Point, radius:number, paint=jade) {
  const [x,y,z] = pos
  b.oval(pos,[radius,radius,.55*radius],gold,undefined,10)
  b.rock([x,y,z+.31*radius],[.8*radius,.86*radius,.55*radius],paint)
}

interface Motion {
  t:number
  run:number
  step:number
  breath:number
  gather:number
  charge:number
  strike:number
  follow:number
  stun:number
  fury:number
  hurt:number
}
type Draw = (b:MeshBuilder)=>void
type Move = (motion:Motion)=>void
export class Rig implements EnemyArt {
  root = new T.Group()
  model = new T.Group()
  body = new T.Group()
  paint = new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.09})
  signal = new T.MeshStandardMaterial({vertexColors:true,roughness:.29})
  moves:Move[] = []
  private motion:Motion = {t:0,run:0,step:0,breath:0,gather:0,charge:0,strike:0,follow:0,stun:0,fury:0,hurt:0}
  private contact = new T.Vector4(0,0,0,0)
  private stride = 0
  private loaded = false
  private transforming = false
  private boss:boolean
  constructor(boss:boolean) {
    this.boss = boss
    this.root.add(this.model)
    this.model.add(this.body)
    // Light the faces nearest the actual contact. Use the regular surface
    // shader, without adding a dynamic light to the rest of the valley.
    this.paint.onBeforeCompile=shader=>{
      shader.uniforms.spark={value:this.contact}
      shader.fragmentShader='uniform vec4 spark;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(spark.w>0.){
          vec3 delta=(viewMatrix*vec4(spark.xyz,1.)).xyz+vViewPosition;
          float d2=dot(delta,delta);
          float facing=saturate(dot(normal,delta)*inversesqrt(.01+d2));
          float hot=spark.w*(.118+.882*facing)/(1.+1.16*d2);
          outgoingLight+=hot*(diffuseColor.rgb+vec3(.44,.18,.04))*vec3(2.34,1.77,1.04);
        }
        #include <opaque_fragment>
      `)
    }
  }
  part(parent:T.Object3D, p:Point, draw:Draw, lit=false) {
    const b = new MeshBuilder()
    draw(b)
    const m = b.mesh(lit ? this.signal : this.paint,!lit)
    m.position.set(...p)
    parent.add(m)
    return m
  }
  eyes(parent:T.Object3D, p:Point, spacing:number, size:number, tilt=.28, color=0xffb832) {
    const eyes = this.part(parent,p,b=>{
      for (const s of sides) {
        const x = s*spacing, rot:Point = [0,s*.16,s*tilt]
        b.oval([x,0,0],[size*1.14,size,.51*size],ink,rot)
        b.oval([x,0,.23*size],[size*.9,size*.77,.43*size],color,rot)
        b.oval([x-s*size*.09,0,.58*size],[.33*size,.55*size,.2*size],0x120f24,rot,10)
        b.oval([x-.18*size,.27*size,.78*size],[.17*size,.17*size,.08*size],0xfffce6,undefined,8)
      }
    })
    this.moves.push(({t,charge,stun,hurt})=>{
      const blink = Math.max(0,1-Math.abs((t+.7)%3.4-1.7)*13)
      eyes.scale.y = (1-.84*blink*(1-charge))*(1-.49*charge-.77*stun)*(1-.38*hurt)
      eyes.rotation.x = -.22*stun-.13*charge
    })
  }
  core(parent:T.Object3D, p:Point, r:number) {
    const socket = this.part(parent,p,b=>{
      b.oval([0,0,0],[1.12,1.12,.52],ink)
      hoop(b,[0,0,.19],1,.13,gold)
      for (let i=0;i<4;i++) {
        const a = i*PI/2
        b.box([1.11*sin(a),1.11*cos(a),.19],[.34,.34,.29],jade,[0,0,PI/4])
      }
    })
    socket.scale.setScalar(r)
    const heart = this.part(socket,[0,0,.36],b=>{
      b.rock([0,0,0],[.96,.96,.88],jade,undefined,1)
      b.rock([0,0,.75],[.44,.56,.23],ivory)
    },true)
    heart.name = 'core'
    this.moves.push(({t,stun,charge,fury})=>{
      // The bezel opens with the windup. A broken guard leaves the gem
      // sitting proud of it, still visible when the head slumps.
      const pulse = sin(10*t)*stun
      socket.scale.setScalar(r*(1+.23*charge+.37*stun))
      socket.rotation.z = (fury+charge)*PI/4+.12*pulse
      heart.position.z = .36+1.32*stun+.43*charge
      heart.scale.setScalar(.82+.08*sin(6*t)+.3*charge+.43*stun+.09*pulse)
      heart.rotation.z = .16*sin(2*t)+stun*PI/2
    })
  }
  animate(dt:number,p:EnemyPose) {
    const m = this.motion
    m.t += dt
    this.stride += dt*p.speed*(this.boss ? 1.58 : 3.6)
    m.run += (clamp(p.speed/2)-m.run)*decay(16,dt)
    m.stun += (Number(p.stagger)-m.stun)*decay(13,dt)
    // Rage also drives windup, but the phase-change pose cannot be
    // interrupted. Its first moving neutral frame ends the violet cue.
    this.transforming = p.phase>=2 && (this.transforming || m.fury===0)
      && (p.windup>0 || dt===0) && !p.attack && !p.stagger && !p.death
    m.fury += (Number(p.phase>=2)-m.fury)*decay(5,dt)
    m.breath = sin(m.t*(this.boss ? 2.8 : 4.6))
    m.step = sin(this.stride)*m.run
    m.hurt = p.hit
    // Gather, lift, then hold still enough to read the silhouette. The
    // transition into strike samples attack=windup=0 for one frame.
    const active = !p.stagger && !p.death
    m.gather = active ? smooth(0,.21,p.windup)*(1-smooth(.21,.56,p.windup)) : 0
    if (active && p.attack>0) {
      // Contact is tested from .093. Keep weight forward through the
      // active frames, with a later accent for trailing limbs and ornaments.
      const release = smooth(0,.14,p.attack)
      m.charge = 1-release
      m.strike = release*(1-.47*smooth(.36,1,p.attack))
      m.follow = smooth(.12,.61,p.attack)
    } else {
      if (active && p.windup) m.charge = smooth(.04,.81,p.windup)
      else if (!active || !this.loaded) m.charge *= Math.exp(-16*dt)
      m.strike *= Math.exp(-(this.boss?10:14)*dt)
      m.follow *= Math.exp(-(this.boss?6:9)*dt)
    }
    this.loaded = active && p.windup>.8
    for (const move of this.moves) move(m)
    // Preserve the shadow side, eyes and bronze inlay during hit stop.
    if(p.contact)this.contact.set(p.contact.x,p.contact.y,p.contact.z,p.hit)
    else this.contact.w=0
    const hit=p.hit*(p.contact ? .05 : 1)
    this.paint.emissive.setRGB(hit*.94+.13*m.charge+.08*m.fury,hit*.36,hit*.2)
    // Amber while winding up, mint only during exposure. Switch on the
    // combat edge even when hit stop freezes the body's easing.
    const open = Number(p.stagger)
    const warm = active && !this.transforming ? m.charge : 0
    this.signal.color.setRGB(1,1-.57*warm,1-.79*warm)
    this.signal.emissive.setRGB(.04+1.27*warm+.22*m.fury*(1-open),
      .2+.07*m.breath+(p.contact ? .522 : 1.13)*open,
      .12+(p.contact ? .36 : .7)*open+Number(this.transforming)*m.charge)
    const scale = 1-.999*smooth(.18,1,p.death)
    this.model.scale.set(scale,scale*(1-.21*m.stun),scale)
    const pitch = -.105*p.hit+.065*m.stun
    const sway = m.stun*(.045+.019*sin(m.t*7))
    // Lift the lower edge when rocking the whole rig around its feet.
    this.model.position.y = scale*(this.boss?1.38:.49)*Math.hypot(pitch,sway)
    this.model.rotation.set(pitch,0,p.death*.86+sway)
  }
}
