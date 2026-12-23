import * as T from 'three'
import { coneCore, hitRadius, laneBack, laneEnd, ringHole, type Zone } from '../game/attacks.ts'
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
  private extent={value:new T.Vector3()}
  private innerEdge={value:false}
  private crests={value:0}
  constructor(answer=false){
    const geometry=new T.BufferGeometry(),idx:number[]=[]
    const columns=this.sides+1
    for(let j=0;j<=this.rows;j++)for(let i=0;i<columns;i++){
      if(i&&j){const k=j*columns+i;idx.push(k-1,k,k-columns,k-columns,k-1-columns,k-1)}
    }
    const count=columns*(this.rows+1)
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage))
    geometry.setIndex(idx)
    const mat=new T.ShaderMaterial({
      uniforms:{warn:this.progress,borders:this.borders,answer:{value:answer},
        extent:this.extent,innerEdge:this.innerEdge,crests:this.crests},
      transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,
      vertexShader:`
        uniform vec3 extent;
        varying vec3 local;
        void main(){
          // Convert nominal strike UVs to the full padded footprint.
          local.xy=vec2(.5+(uv.x-.5)*extent.x,(uv.y-extent.y)/extent.z);
          // Fold before interpolation so the cone's rear fan (angles
          // outside the sector) has a continuous lip across the seam.
          local.z=max(0.,min(local.x,1.-local.x));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 local;
        uniform float warn,borders,crests;
        uniform bool answer,innerEdge;
        void main(){
          // Measure the inset in screen pixels. A bright lip with a dark
          // inner edge stays distinct on both gold inlay and dark ground.
          vec3 px=clamp(fwidth(local),vec3(.0005),vec3(.04));
          float d=(innerEdge?min(local.y,1.-local.y):1.-local.y)/px.y;
          if(borders>.5)d=min(d,local.z/px.z);
          float imminent=smoothstep(.72,.98,warn);
          float rim=1.-smoothstep(1.,2.25,d);
          float keyline=1.-smoothstep(2.5,4.,d);
          // Echoes carry a second fine gold thread inside the dark band.
          if(answer){
            rim=max(rim,1.-smoothstep(.35,1.3,abs(d-4.5)));
            keyline=1.-smoothstep(5.,6.5,d);
          }
          // Bend only the moving front into an arrow on lanes. The
          // silhouette and both endpoints of the sweep stay fixed.
          float bend=borders>1.5?.29*warn*(1.-warn)*abs(2.*local.x-1.):0.;
          float front=(local.y+bend-warn)/px.y;
          float stripe=1.-smoothstep(1.,2.8+imminent,abs(front));
          float swept=1.-smoothstep(-1.,1.,front);
          vec3 warm=answer?mix(vec3(.47,.08,.51),vec3(.79,.21,.47),swept)
                          :mix(vec3(.91,.075,.095),vec3(1.,.21,.08),swept);
          vec3 gold=answer?vec3(1.,.92,.52):vec3(1.,.84,.54);
          vec3 ink=vec3(.12,.042,.065);
          warm=mix(warm,mix(vec3(1.,.71,.22),gold,imminent),stripe);
          float fill=.29+.09*swept+.16*imminent+.38*stripe;
          // Small outlined chevrons lift together on jumpable waves.
          if(crests>0.){
            // Place vertices in strike space. Dividing each coordinate
            // by a changing derivative first bends the arrow at a grazing
            // angle, especially on the far side of a large ring.
            float x=abs(fract(local.x*crests)-.5);
            float y=local.y-.68-.065*imminent+.26*x;
            float dy=clamp(fwidth(y),.003,.085);
            float side=(x-.174)/max(.001,crests*px.x);
            float mark=max((abs(y)-.012)/dy-.6,side);
            float shadow=1.-smoothstep(.7,2.,mark);
            float tip=1.-smoothstep(-.5,.6,mark);
            warm=mix(warm,mix(ink,gold,tip),shadow);
            fill=max(fill,shadow*(.8+.17*imminent));
          }
          warm=mix(warm,ink,keyline);
          warm=mix(warm,gold,rim);
          gl_FragColor=vec4(warm,max(fill,.82*keyline+.16*rim));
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
    const {geometry}=this.mesh
    const {position,uv}=geometry.attributes
    const lane=s.shape==='lane',cone=s.shape==='cone',ring=s.shape==='ring'
    const radius=hitRadius(s),near=lane?-laneBack:ring?ringHole(s):0
    const far=lane?laneEnd(s):radius
    // Keep the existing strike-space UV reference, including its tiny
    // radial inset. The mesh itself reaches all the way to the center.
    const start=lane?0:ring?s.depth:.016,span=lane?s.depth:s.radius-start
    this.extent.value.set(lane?s.radius/radius:1,(near-start)/span,(far-near)/span)
    this.innerEdge.value=lane||ring
    this.crests.value=s.air?(cone?5:ring?16:10):0
    this.borders.value=lane?2:cone?1:0
    this.progress.value=0
    const a=Math.cos(yaw),b=Math.sin(yaw)
    for(let j=0;j<=this.rows;j++)for(let i=0;i<=this.sides;i++){
      const u=i/this.sides,k=j*(this.sides+1)+i
      let r=mix(near,far,j/this.rows),angle=TAU*u
      if(cone){
        // Two fans meet at row 1 (the origin). The rear arc ends at
        // the core, while the front continues along the sector sides.
        r=j===0?coneCore:j===1?0:mix(coneCore,far,(j-2)/(this.rows-2))
        angle=j===0?mix(s.depth,TAU-s.depth,u):mix(-s.depth,s.depth,u)
      }
      const x=lane?mix(-radius,radius,u):r*Math.sin(angle)
      const z=lane?r:r*Math.cos(angle)
      const wx=o.x+x*a+z*b,wz=o.z-x*b+z*a
      position.setXYZ(k,wx,Math.max(land.floor(wx,wz),land.water)+.113,wz)
      let across=lane?.5+.5*x/s.radius:cone&&r===0?.5:u
      if(cone&&j===0){
        // Resolve the ±π seam on the same side as the stored vertex.
        const dx=position.getX(k)-o.x,dz=position.getZ(k)-o.z
        across=.5+.5*Math.atan2(dx*a-dz*b,dx*b+dz*a)/s.depth
      }
      uv.setXY(k,across,(r-start)/span)
    }
    position.needsUpdate=uv.needsUpdate=true
    // Three caches these across casts, even when the next strike moves.
    if(geometry.boundingSphere)geometry.computeBoundingSphere()
    if(geometry.boundingBox)geometry.computeBoundingBox()
    this.mesh.visible=true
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
