import * as T from 'three'
import { MeshBuilder, type Point } from './mesh.ts'
import { glow } from '../game/dew.ts'
import { clamp, random, smooth, TAU } from '../engine/math.ts'
import { dial } from './ritual.ts'
import type { Land } from '../world/valley.ts'

const red=0xae343b, gold=0xffba57, ink=0x2a2840, snow=0xfffcf0, cedar=0x753334

function solid(b:MeshBuilder){
  return b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.71}))
}

function envelope(b:MeshBuilder,y:number,z:number){
  b.box([0,y,z],[.683,.425,.067],0xfff4c8)
  for(const s of [-1,1]){
    b.beam([s*.327,y+.187,z+.047],[0,y-.043,z+.047],.016,0xa27554)
    for(let j=0;j<3;j++)
      b.box([s*(.312-.051*j),y-.178,z+.036],[.032,.024,.016],j%2?0x326a78:0xe1503d,[0,0,-.29])
  }
  b.oval([0,y-.048,z+.058],[.083,.081,.03],red)
  b.oval([0,y-.048,z+.079],[.041,.041,.014],gold)
}

export function postbox(){
  const root=new T.Group(),b=new MeshBuilder()
  b.pillar([0,.11,0],.73,.57,.48,0x667396,8)
  b.pillar([0,.59,0],.33,.28,.78,cedar,8)
  b.pillar([0,.87,0],.39,.39,.22,gold,8)
  b.box([0,1.44,0],[1.16,1.22,.91],red)
  b.box([0,1.48,.476],[.967,.963,.057],cedar)
  b.box([0,1.77,.531],[.845,.152,.085],ink)
  b.box([0,1.86,.57],[.948,.063,.17],gold)
  envelope(b,1.34,.52)
  for(const s of [-1,1]){
    b.box([s*.527,1.495,.502],[.056,1.06,.087],gold)
    b.box([s*.371,2.164,0],[.935,.18,1.34],ink,[0,0,-s*.34])
    b.box([s*.4,2.25,0],[.922,.147,1.39],snow,[0,0,-s*.34])
    b.oval([s*.65,1.98,.532],[.117,.144,.106],gold)
  }
  b.oval([0,2.38,0],[.14,.14,.74],snow)
  b.oval([0,.34,0],[.61,.13,.61],snow)
  const light=glow(0xffc568,1.84)
  root.add(solid(b),light)
  light.position.set(0,1.77,.59)
  return {root,update(t:number){light.material.uniforms.scale.value=1.38+.36*Math.cos(3*t)}}
}

export function postmark(){
  const root=new T.Group(),b=new MeshBuilder()
  envelope(b,0,0)
  const note=solid(b),letter=glow(0xffdf98,1.93)
  const ring=dial(1.11,0xffab5b,6)
  root.add(note,letter,ring.root)
  return {root,ring,update(t:number){
    ring.update(t)
    note.position.y=letter.position.y=1.17+.14*Math.sin(2.17*t)
    note.rotation.set(-.16,t*1.09,.14*Math.sin(1.7*t))
  }}
}

export function tracks(land:Land,from:T.Vector3,to:T.Vector3){
  const root=new T.Group(),b=new MeshBuilder()
  const a=Math.atan2(to.x-from.x,to.z-from.z),s=Math.sin(a),c=Math.cos(a)
  const steps=Math.floor(from.distanceTo(to)/1.31)
  for(let i=1;i<steps;i++){
    const f=i/steps
    for(const side of [-1,1]){
      const x=from.x+(to.x-from.x)*f+c*.168*side+s*.103*side
      const z=from.z+(to.z-from.z)*f-s*.168*side+c*.103*side
      const y=land.floor(x,z)
      b.oval([x,y+.021,z],[.094,.042,.176],0x5275ac,[0,a,0],7)
      for(let j=-1;j<=1;j++){
        const u=x+c*j*.078+s*.214,v=z-s*j*.078+c*.214
        b.oval([u,land.floor(u,v)+.023,v],[.044,.031,.054],0x446394,[0,a,0],5)
      }
    }
  }
  root.add(b.mesh(new T.MeshLambertMaterial({vertexColors:true}),false))
  return root
}

export function lip(atTop:boolean){
  const root=new T.Group(),b=new MeshBuilder()
  const ring=dial(1.68,atTop?0xf58252:0xf3db79,10)
  for(const s of [-1,1]){
    const x=s*1.78
    b.pillar([x,.74,0],.059,.046,1.97,cedar,8)
    b.oval([x,1.81,0],[.099,.17,.099],gold)
    b.box([x+s*.18,1.24,0],[.35,.82,.054],red)
    b.box([x+s*.18,1.27,.042],[.19,.19,.03],snow,[0,0,.785])
  }
  root.add(solid(b),ring.root)
  return {root,ring,update(t:number){ring.update(t)}}
}

export function paws(route:T.Vector3[]){
  const root=new T.Group(),b=new MeshBuilder()
  const dots:ReturnType<typeof glow>[]=[]
  for(let i=1;i<=7;i++){
    const p=route[i],x=p.x+(i%2===1?-.44:.44),y=p.y+.69,z=p.z-.43
    const o:Point=[x,y,z]
    b.oval(o,[.26,.17,.119],0x514e83,undefined,9)
    b.oval([x,y,z+.055],[.215,.14,.099],gold,undefined,8)
    for(let j=-1;j<=1;j++){
      const a=j*.8
      b.oval([x+.246*Math.sin(a),y+.266*Math.cos(a),z+.05],[.081,.12,.092],0xff8b56,[0,0,-a],8)
    }
    const glint=glow(0xffd06f,1.71)
    glint.position.set(x,y,z+.09)
    dots.push(glint)
    root.add(glint)
  }
  root.add(solid(b))
  return {root,update(t:number,n:number){dots.forEach((d,i)=>{
    d.visible=n>=i&&n<i+1
    d.material.uniforms.scale.value=1.26+.44*Math.sin(5.53*t)
  })}}
}

/** Alternating avalanches mark one narrow lane, then move from the
 * northern rim to the southern rim. The warning and collision share x,z. */
export function avalanche(){
  const root=new T.Group(),b=new MeshBuilder(),snowbank=new T.Group(),rng=random(1718)
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.421,h=rng(.51,1.34)
    b.rock([x,h*.43,rng(-.53,.27)],[.72,h,.71],i%2?0xa0e4fa:0xe5faff,[.18,i,.23])
    b.rock([x,.19,.94],[.62,rng(.21,.42),.62],snow)
  }
  snowbank.add(solid(b))
  const ramp=new T.Mesh(new T.PlaneGeometry(5.46,19),new T.MeshBasicMaterial({
    color:0xb43350,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide,
  }))
  ramp.rotation.x=-Math.PI/2
  const ink=new MeshBuilder()
  for(const side of [-1,1])ink.box([side*2.72,.04,0],[.051,.05,19],0xffc466)
  for(let i=0;i<6;i++){
    const z=-8+i*3
    for(const s of [-1,1])ink.beam([s*1.34,.07,z],[0,.07,z+.69],.054,0xffbb81)
  }
  root.add(ramp,snowbank,ink.mesh(new T.MeshBasicMaterial({vertexColors:true}),false))
  root.visible=false
  return {root,update(t:number,progress:number){
    snowbank.visible=progress>=0
    const f=clamp(progress)
    snowbank.position.z=19*f-9.5
    snowbank.scale.y=smooth(-.14,.09,progress)*(1-smooth(.89,1,f))
    ramp.material.opacity=progress<0?.36+.099*Math.cos(t*TAU*2):.18
  }}
}

/** A small ring of pressure marks that disappear in the next gust. Each
 * oriented quad follows the local incline. One draw covers all footprints. */
export function snowTrail(land:Land){
  const n=42,clock={value:0},slot=new T.Object3D(),normal=new T.Vector3(),up=new T.Vector3(0,1,0)
  const stamps=new T.InstancedBufferAttribute(new Float32Array(n).fill(-60),1)
  const sole=new T.PlaneGeometry(.39,.57).rotateX(-Math.PI/2)
  sole.setAttribute('stamp',stamps)
  const mat=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:`attribute float stamp;uniform float clock;
      varying vec2 v; varying float age;
      void main(){
        age=clock-stamp;
        v=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v; varying float age;
      void main(){
        vec2 p=v*vec2(1.,.88);
        float cut=length(p+vec2(.0,.087))-.302;
        for(int i=-1;i<=1;i++){
          float signX=float(i);
          cut=min(cut,length(p-vec2(signX*.214,.253-.054*abs(signX)))-.112);
        }
        float edge=smoothstep(-.034,.038,cut);
        float fade=(1.-smoothstep(.019,.096,cut))*(1.-smoothstep(1.,19.,age));
        gl_FragColor=vec4(mix(vec3(.143,.327,.491),vec3(.929,.995,1.),edge),fade*.51);
      }`,
  })
  const root=new T.InstancedMesh(sole,mat,n)
  root.frustumCulled=false;root.count=0
  let i=0
  return {root,step(p:T.Vector3,yaw:number,t:number){
    const offset=i%2===0?.173:-.173
    const x=p.x+Math.cos(yaw)*offset,z=p.z-Math.sin(yaw)*offset
    const y=land.floor(x,z)
    if(y<.22||Math.abs(y-p.y)>.32)return
    normal.set(land.floor(x-.15,z)-land.floor(x+.15,z),.3,land.floor(x,z-.15)-land.floor(x,z+.15)).normalize()
    slot.position.set(x,y+.056,z)
    slot.quaternion.setFromUnitVectors(up,normal)
    slot.rotateY(yaw+Math.PI+offset*.7)
    slot.updateMatrix()
    root.setMatrixAt(i,slot.matrix);stamps.setX(i,t)
    stamps.needsUpdate=root.instanceMatrix.needsUpdate=true
    root.count=Math.min(n,root.count+1)
    i=(i+1)%n
  },update(t:number){clock.value=t}}
}
