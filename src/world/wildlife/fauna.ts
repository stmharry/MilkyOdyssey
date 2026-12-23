import * as T from 'three'
import { decay, smooth, TAU } from '../../engine/math.ts'
import type { Land } from '../valley.ts'
import { model, type Species } from './models.ts'

const {sin,cos,atan2}=Math
const swimRate=TAU/11
interface Site {
  kind:Species
  count:number
  x:number
  z:number
  range:number
}

// One clearing per chapter. The forest already has its own moths.
const sites:Partial<Record<number,Site>>={
  0:{kind:'swallow',count:2,x:8,z:5,range:18},
  2:{kind:'kestrel',count:1,x:-6,z:5,range:22},
  3:{kind:'fusilier',count:4,x:-1,z:7,range:21},
  4:{kind:'crane',count:1,x:2,z:11,range:23},
  5:{kind:'swallowtail',count:2,x:-13,z:22,range:16},
  6:{kind:'moon moth',count:2,x:29.5,z:-6,range:14},
}

function animalMaterial(focus:T.Vector3){
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    shader.uniforms.subject={value:focus}
    shader.vertexShader=`
      uniform vec3 subject;
      attribute vec3 reach;
      attribute vec4 stroke;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      vec2 bend=reach.x*stroke.xy+reach.y*stroke.zw;
      if(reach.z==0.)transformed.xz+=vec2(bend.y,-bend.x);
      else transformed.xy+=vec2(reach.z*bend.x,bend.y);

      // Keep whole silhouettes clear of a close lens and of the line
      // between the camera and the lead, even when orbiting underwater.
      vec3 eye=(modelMatrix*instanceMatrix[3]).xyz-cameraPosition;
      vec3 ray=subject-cameraPosition;
      float along=clamp(dot(ray,eye)/max(.01,dot(ray,ray)),0.,1.);
      transformed*=smoothstep(2.4,4.,length(eye))*smoothstep(.9,1.75,length(eye-ray*along));
    `)
  }
  return m
}

class Encounter {
  readonly mesh:T.InstancedMesh
  private stroke:T.InstancedBufferAttribute
  private focus=new T.Vector3()
  private angles=new T.Euler(0,0,0,'YXZ')
  private transform=new T.Matrix4()
  private scale=new T.Vector3()
  private alarm:Float32Array
  private heights:Float32Array

  constructor(private site:Site,land:Land){
    const {kind,x,z,count}=site
    const g=model(kind)
    this.stroke=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute('stroke',this.stroke)
    this.mesh=new T.InstancedMesh(g,animalMaterial(this.focus),count)
    this.mesh.name=kind
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.visible=false
    this.alarm=new Float32Array(count)
    this.heights=new Float32Array(count)
    // Enclose the entire circuit so Three never caches a single frame's bounds.
    this.mesh.boundingSphere=new T.Sphere(new T.Vector3(x,kind==='kestrel'?8:2,z),10)
    for(let i=0;i<count;i++){
      if(kind==='swallowtail')this.heights[i]=land.ground(x+(i?4.6:-4.6),z)+1.28
      else if(kind==='moon moth')this.heights[i]=land.ground(x+(i?-.93:.93),z+(i?1.5:-1.5))+.94
      else if(kind==='crane')this.heights[i]=land.floor(x,z)
      else this.heights[i]=land.water
    }
  }

  update(t:number,dt:number,p:T.Vector3,q:number){
    const {kind,x,z,count,range}=this.site
    const distance=Math.hypot(x-p.x,z-p.z)
    this.mesh.visible=q>0&&distance<range
    // Opaque water hides the school between breaches unless diving.
    if(this.mesh.visible&&kind==='fusilier'&&p.y>this.heights[0]-.6)
      this.mesh.visible=cos((t-2.7)*swimRate)>.72
    if(!this.mesh.visible)return
    this.focus.set(p.x,p.y+1.25,p.z)
    this.mesh.count=q===1&&kind==='fusilier'?3:count
    const fade=smooth(range,range-3,distance)
    for(let i=0;i<this.mesh.count;i++){
      if(kind==='fusilier')this.swim(t,dt,p,i,fade)
      else if(kind==='moon moth'||kind==='swallowtail')this.feed(t,dt,p,i,fade)
      else this.fly(t,dt,p,i,fade)
    }
    this.mesh.instanceMatrix.needsUpdate=this.stroke.needsUpdate=true
  }

  private startle(i:number,dt:number,p:T.Vector3,x:number,z:number,r:number){
    // Rise quickly, settle much more slowly after the player has passed.
    const near=smooth(r,r*.38,Math.hypot(x-p.x,z-p.z))
    const a=this.alarm[i]
    return this.alarm[i]=a+(near-a)*decay(near>a?7:1.55,dt)
  }

  private pose(i:number,x:number,y:number,z:number,yaw:number,pitch:number,bank:number,
    inner:number,outer:number,size:number){
    const m=this.transform.makeRotationFromEuler(this.angles.set(-pitch,yaw,bank))
    m.scale(this.scale.setScalar(size)).setPosition(x,y,z)
    this.mesh.setMatrixAt(i,m)
    // Store displacements from rest. The shoulder and wrist angles are
    // absolute so primaries can trail the upstroke and flatten on a glide.
    this.stroke.setXYZW(i,cos(inner)-1,sin(inner),cos(outer)-1,sin(outer))
  }

  private fly(t:number,dt:number,p:T.Vector3,i:number,fade:number){
    const {kind,x,z}=this.site
    const hawk=kind==='kestrel',crane=kind==='crane'
    const phase=(t-2-i*.53)*(hawk?.67:crane?.48:.95)
    // A kestrel hangs into the wind, then dives down the west side of
    // the gap, well clear of the player's rope arc.
    const a=hawk?phase+.9*sin(phase):phase
    const s=sin(a),c=cos(a)
    // Tilt the swallow run to follow the bend east of the bridge.
    const rx=hawk?3.38:crane?7:4.36-i*.44,rz=hawk?2.56:crane?4:2.1
    const tilt=kind==='swallow'?.16:0
    const u=x+rx*s,v=z+rz*c+tilt*rx*s
    const dx=rx*c,dz=-rz*s+tilt*dx
    const alarm=this.startle(i,dt,p,u,v,hawk?4:4.8)
    const rise=(hawk?1.65:crane?1.83:1.59)+.21*sin(.52*t+i)
    const h=this.heights[i]+(hawk?5.45:crane?1.21:.35+i*.32)+rise*(1-c)
    const beat=t*(hawk?22:crane?10.3:34)+3.8*i+.94*sin(3*a)
    const hover=hawk?smooth(-.6,-.98,c):0
    const work=Math.max(alarm,hover,smooth(.21,.86,sin(a+.1)))
    const inner=.105+work*.66*sin(beat)
    const outer=.034+work*.83*sin(beat-.74)
    const bank=-(.14+.62*s*s)*(crane?.57:1)*(1-hover)
    this.pose(i,u,h+alarm*2.42+.046*work*sin(beat-1.4),v,atan2(dx,dz),
      atan2(rise*s,Math.hypot(dx,dz))+.27*hover,bank,inner,outer,fade*(hawk?1.28:crane?1.51:1-i*.12))
  }

  private swim(t:number,dt:number,p:T.Vector3,i:number,fade:number){
    const {x,z}=this.site
    // Sweep over the sunken stairs between the pearl beds. The first
    // two breach in succession, then descend back into the school.
    const a=(t-2.5-i*.39)*swimRate
    const s=sin(a),c=cos(a),rx=4.18,rz=3.24-i*.32
    const u=x+rx*s,v=z+rz*c
    const alarm=this.startle(i,dt,p,u,v,3.7)
    // Match gravity at the apex and ease the arc into the underwater
    // route with a continuous tangent as the tail takes over.
    const leap=3.4-i*.64
    const curvature=(9.81/(swimRate*swimRate)-.72)/(2*leap)
    const pulse=i<2?Math.max(0,1-curvature*(1-c)):0
    const lift=leap*pulse*pulse
    const y=this.heights[i]-2.57+.18*cos(2*a)+.19*i+lift-1.12*alarm
    const dy=-.36*sin(2*a)-2*curvature*leap*s*pulse
    const beat=t*15+i*1.9+1.1*sin(2*a)
    const thrust=.37+.27*alarm-.19*pulse
    this.pose(i,u,y,v,atan2(rx*c,-rz*s),atan2(dy,Math.hypot(rx*c,rz*s)),
      -.14+.15*sin(3*a),thrust*sin(beat),thrust*1.74*sin(beat-.94),fade*(1-.075*i))
  }

  private feed(t:number,dt:number,p:T.Vector3,i:number,fade:number){
    const {kind,x,z}=this.site,moon=kind==='moon moth'
    const a=t*(moon?.94:1.42)+i*2.7
    // Ease nearly to rest at a flower, then cross to the next spray.
    const visit=a-(moon?.42:.89)*sin(a),side=i?1:-1
    const u=x+(moon?-.93*side:4.6*side)+.46*sin(visit)
    const v=z+(moon?1.5*side:0)+.97*cos(visit)
    const alarm=this.startle(i,dt,p,u,v,3.15)
    const loft=.5-.5*cos(a)
    const y=this.heights[i]+.81*loft+.065*sin(4*a)+1.63*alarm
    const beat=t*(moon?24:31)+i*1.7+.55*sin(3*a)
    const flap=.26+Math.max(loft,alarm)*.59
    this.pose(i,u,y,v,atan2(.46*cos(visit),-.97*sin(visit)),.24+.16*sin(a),
      -.32*loft,.52+flap*sin(beat),.46+flap*sin(beat-.32),fade*(moon?.88:.76))
  }
}

export function encounter(land:Land){
  const site=sites[land.id]
  if(site)return new Encounter(site,land)
}
