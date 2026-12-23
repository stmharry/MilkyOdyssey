import * as T from 'three'
import type { Zone } from '../game/attacks.ts'
import type { Land } from '../world/valley.ts'
import { mix, TAU } from '../engine/math.ts'
import { MeshBuilder,tint } from './mesh.ts'
import { timber } from '../world/pigment.ts'

export class Warning {
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private rows=9
  private sides=48
  private progress={value:0}
  private borders={value:0}
  constructor(answer=false){
    const geometry=new T.BufferGeometry(),uv:number[]=[],idx:number[]=[]
    const columns=this.sides+1
    for(let j=0;j<=this.rows;j++)for(let i=0;i<columns;i++){
      uv.push(i/this.sides,j/this.rows)
      if(i&&j){const k=j*columns+i;idx.push(k-1,k,k-columns,k-columns,k-1-columns,k-1)}
    }
    const count=columns*(this.rows+1)
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(idx)
    const mat=new T.ShaderMaterial({
      uniforms:{warn:this.progress,borders:this.borders,answer:{value:answer}},
      transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,
      vertexShader:`varying vec2 local;
        void main(){local=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying vec2 local;
        uniform float warn,borders;
        uniform bool answer;
        void main(){
          // Measure the inset in screen pixels. A bright lip with a dark
          // inner edge stays distinct on both gold inlay and dark ground.
          vec2 px=clamp(fwidth(local),vec2(.002),vec2(.04));
          vec2 edge=min(local,1.-local)/px;
          float d=borders>.5?min(edge.x,edge.y):edge.y;
          float rim=1.-smoothstep(1.,2.25,d);
          float keyline=1.-smoothstep(2.5,4.,d);
          // Bend only the moving front into an arrow on lanes. The
          // silhouette and both endpoints of the sweep stay fixed.
          float bend=borders>1.5?.29*warn*(1.-warn)*abs(2.*local.x-1.):0.;
          float front=(local.y+bend-warn)/px.y;
          float stripe=1.-smoothstep(1.,2.8,abs(front));
          float swept=1.-smoothstep(-1.,1.,front);
          float imminent=smoothstep(.72,.98,warn);
          vec3 warm=mix(vec3(.91,.075,.095),vec3(1.,.21,.08),swept);
          warm=mix(warm,vec3(1.,.71,.22),stripe);
          warm=mix(warm,vec3(.55,.035,.06),keyline);
          warm=mix(warm,vec3(1.,.84,.54),rim);
          if(answer){
            warm=mix(vec3(.47,.08,.51),vec3(.79,.21,.47),swept);
            warm=mix(warm,vec3(1.,.79,.38),stripe);
            warm=mix(warm,vec3(.32,.07,.28),keyline);
            warm=mix(warm,vec3(1.,.92,.52),rim);
          }
          float fill=.29+.09*swept+.16*imminent;
          gl_FragColor=vec4(warm,max(fill+.38*stripe,.76*keyline+.21*rim));
        }`,
    })
    mat.forceSinglePass=true
    this.mesh=new T.Mesh(geometry,mat)
    this.mesh.frustumCulled=false
    this.mesh.visible=false
    this.mesh.renderOrder=3
  }
  draw(zone:Zone,land:Land){
    const {strike:s,yaw,origin:o}=zone
    const position=this.mesh.geometry.attributes.position
    const lane=s.shape==='lane',cone=s.shape==='cone'
    this.borders.value=lane?2:cone?1:0
    this.progress.value=0
    const a=Math.cos(yaw),b=Math.sin(yaw)
    for(let j=0;j<=this.rows;j++)for(let i=0;i<=this.sides;i++){
      const u=i/this.sides,v=j/this.rows
      const r=mix(s.shape==='ring'?s.depth:.016,s.radius,v)
      const angle=cone?mix(-s.depth,s.depth,u):TAU*u
      const x=lane?mix(-s.radius,s.radius,u):r*Math.sin(angle)
      const z=lane?s.depth*v:r*Math.cos(angle)
      const wx=o.x+x*a+z*b,wz=o.z-x*b+z*a
      position.setXYZ(j*(this.sides+1)+i,wx,Math.max(land.floor(wx,wz),land.water)+.113,wz)
    }
    position.needsUpdate=true;this.mesh.visible=true
  }
  update(value:number){this.progress.value=value}
}

export function crate() {
  const m=new MeshBuilder()
  const dark=0x5f3827,side=0xa56339,brace=0xb88047,nail=0x423c37
  m.box([0,.512,0],[1.01,1.018,1.01],dark)
  for(let i=0;i<5;i++){
    const x=(i-2)*.191
    const plank=tint(side,.876+.197*Math.sin(i*1.521))
    m.box([x,.532,0],[.174,1.06,1.036],plank)
    m.box([0,.48,x],[1.036,.916,.175],plank)
  }
  for(const h of [.091,.966])m.box([0,h,0],[1.162,.123,1.147],0x8f4e2b)
  for(const s of [-1,1]){
    m.box([0,.55,.54*s],[1.29,.112,.087],brace,[0,0,.77*s])
    m.box([.54*s,.55,0],[.087,.112,1.29],brace,[.77*s,0,0])
    for(const h of [.091,.966]){
      for(const j of [-1,1]){
        m.box([.438*j,h,.578*s],[.05,.052,.022],nail)
        m.box([.581*s,h,.429*j],[.027,.052,.05],nail)
      }
    }
    m.box([.413*s,.538,.006],[.072,1.042,1.151],dark)
    m.box([0,1.073,.397*s],[1.054,.035,.093],brace)
  }
  return m.mesh(timber())
}
