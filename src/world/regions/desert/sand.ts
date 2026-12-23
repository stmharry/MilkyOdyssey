import * as T from 'three'
import { noiseAtlas } from '../../sky.ts'
import { Craft, cos, random, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { smooth } from '../../../engine/math.ts'
import type { Land, Wall } from '../../valley.ts'
import { erode } from './erosion.ts'
import { spall } from './stone.ts'

// Resistant caprock over a red sandstone bed and a softer purple shale.
// Different erosion depths expose either a broad terrace or a narrow fin.
const beds=[
  [-.45,1,0x763a39],[.06,.99,0xa9533b],[.21,.83,0xcd6442],
  [.25,.81,0x823339],[.275,.87,0xe99654],[.305,.86,0xffbb71],
  [.35,.77,0xbd5133],[.56,.72,0xdf7646],[.58,.71,0xf69557],
  [.62,.69,0x9b4239],[.78,.63,0x80383c],[.81,.71,0xb14a31],
  [.84,.72,0xf49c54],[.96,.7,0xe07844],[1,.64,0xffca80],
]
export function sandstone(land:Land,walls:Wall[]){
  // Batch by compass sector so out-of-view cliff faces can be culled
  // independently in the main and shadow passes.
  const sectors=Array.from({length:8},()=>new Craft()),rng=random(2523)
  function bluff(x:number,z:number,r:number,h:number,near=true){
    const b=sectors[Math.floor(8*(Math.atan2(x,z)/TAU+1))%8]
    const y=land.ground(x,z),phase=rng(0,TAU),lean=rng(-.12,.12)
    // Keep erosion and debris independent of the placement sequence.
    const rand=random(Math.floor(phase*1e6)),sides=near?12:9
    const taper=rand(-.26,.12),shelf=rand(.21,.49),cap=rand(.69,.9)
    const slope=rand(-.09,.09),oxide=rand(.8,1.1)
    const joints=Array.from({length:sides},(_,i)=>{
      const a=(i+rand(-.21,.21))*TAU/sides
      // Broad planes, with a few recessed vertical joints that run through
      // multiple beds. Keep these fractures aligned across the thin seams.
      const bevel=1/Math.max(Math.abs(sin(a)),Math.abs(cos(a)))
      const cut=i%3===1?rand(.04,.22):0
      return {a:a+phase,w:(.64+.36*bevel)*rand(.9,1.02)-cut,cut,light:rand(.82,1.08)-cut*1.6}
    })
    // Split the normals at each major joint, sharing vertices inside a face.
    for(let start=0;start<sides;start+=3){
      let previous=0
      for(const [t,w,c] of beds){
        const edge=b.positions.length/3
        const level=t<.305?t*shelf/.305:t<.81?shelf+(cap-shelf)*(t-.305)/.505:cap+(1-cap)*(t-.81)/.19
        for(let i=start;i<=start+3;i++){
          const {a,w:width,cut,light}=joints[i%sides]
          const fault=slope*sin(a)+.026*cos(3*a+phase+2*t)-cut*.18
          const radius=r*(w+taper*Math.max(0,t))*(width+.04*cos(a*3+t*5))
          const u=x+radius*sin(a)+r*lean*t,v=z+radius*cos(a)+.077*r*t
          const height=y+h*(level+fault)
          const streak=.92+.11*sin(5*a+t*3)+.07*cos(a*2-phase+t*6)
          b.vertex(u,t<0?Math.min(height,land.ground(u,v)-.45):height,v,tint(c,oxide*light*streak))
          const k=b.positions.length/3-1
          if(i>start&&t>0)b.quad(previous+i-start-1,previous+i-start,k,k-1)
        }
        previous=edge
      }
      const top=b.positions.length/3
      for(let i=0;i<4;i++){
        const j=(previous+i)*3
        b.vertex(b.positions[j],b.positions[j+1],b.positions[j+2],0xf6ad67)
        if(i)b.indices.push(top+i-1,top+i,top+4)
      }
      b.vertex(x+r*lean,y+h*1.018,z+.077*r,0xffda91)
    }
    if(near)for(let j=0;j<3;j++){
      const a=phase+j*2.12
      for(let i=0;i<4;i++){
        const angle=a+rand(-.37,.37),d=r*(.91+i*.067),size=Math.min(1.25,r*.36)*(.98-i*.19)
        const u=x+d*sin(angle),v=z+d*cos(angle)
        if(!land.clear(u,v,size))spall(b,land,u,v,size,size*rand(.42,1.19),angle+i,i%2?0xd77a49:0xb85537)
      }
    }
    if(Math.hypot(x,z)<land.limit+r*1.22){
      walls.push({x,y:y+.3*h,z,width:1.93*r,height:1.48*h,depth:1.93*r,round:true})
    }
  }
  // Lower the rim in the two portal directions and leave sky between
  // offset clusters of mesas, with a second line of spires in the gaps.
  for(let i=0;i<22;i++){
    const a=TAU*(i+.24)/22
    const gate=smooth(.11,.7,Math.abs(sin(a)))
    const r=rng(6,9.6),d=47.6+r
    bluff(d*sin(a),d*cos(a),r,rng(10,22)*(.29+.71*gate),false)
    if(i%3!==0){
      const v=a+.124
      bluff(51*sin(v),51*cos(v),rng(3,5.5),rng(7,17)*(.42+.58*gate),false)
    }
  }
  for(const [x,z,r,h] of [
    [-36,18,5.8,12],[-32,14,3.55,6],[-39,12,4.2,15],[-25,33,5,10],[-20,35,3.5,5],
    [-40,-14,3.3,8.4],[-41,-10,2.8,4.6],[-28,-34,3,8.5],[-32,-32,2.5,5],
    [37,-15,4,9],[41,-10,2.83,12.5],[40,-4,3.26,7.8],[37,1,3.9,5.5],
    [35,16,6,13],[32,21,3.7,8.3],[31,12,2.4,6.7],[24,29,4,7],[18,34,4.3,10.5],
    [27,-35,4.1,10.6],[32,-31,3.3,6],[21,-36,2.58,5.5],
    [-15,1.4,3.55,5.3],[-11.6,3.3,1.68,3.28],[14,4.35,2.31,4.7],[16.8,5.2,1.53,2.9],
    [-14,27,2.15,4.7],[14,29,2.18,3.9],
  ])bluff(x,z,r,h)
  const root=new T.Group()
  const stone=new T.MeshLambertMaterial({vertexColors:true})
  erode(stone)
  for(const sector of sectors)root.add(sector.mesh(stone))
  return {root}
}

// Ground-hugging sand tails. The geometry is fixed to the dune profile.
// Advect the crest and its smaller trailing wisps along each curved strip.
export function powderWind(land:Land){
  const rng=random(127),b=new Craft(),motion:number[]=[],steps=9
  for(let i=0;i<105;i++){
    const x=rng(-41,36),z=rng(-38,38)
    if(Math.hypot(x,z)>39||land.bank(x,z)<4||Math.hypot(x-20,z+20)<13)continue
    const length=rng(4,9),phase=rng(0,TAU),speed=rng(.19,.37),height=rng(.14,.65)
    for(let j=0;j<3;j++){
      const start=b.positions.length/3
      for(let n=0;n<=steps;n++){
        const t=n/steps,u=x+length*t-.41*j,v=z+1.03*sin(t*3.4+phase)+j*.29
        const y=land.ground(u,v)+height+j*.065+.18*sin(t*TAU+phase)
        for(const side of [-1,1]){
          b.vertex(u,y+side*(j===0?.129:.047),v+side*.038,0xffdf8a)
          motion.push(t,side,phase+j*.039,speed)
        }
        const k=start+2*n
        if(n)b.quad(k-2,k,k+1,k-1)
      }
    }
  }
  const geo=b.geometry()
  geo.setAttribute('flow',new T.Float32BufferAttribute(motion,4))
  const time={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec4 wind;
      attribute vec4 flow;
      void main(){
        wind=flow;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec4 wind;
      void main(){
        float t=wind.x;
        float head=fract(time*wind.w+wind.z)*1.65-.055;
        float d=head-t;
        float streak=smoothstep(-.032,.06,d)*(1.-smoothstep(.071,.59,d));
        float falloff=(1.-wind.y*wind.y)*smoothstep(0.,.2,t)*(1.-smoothstep(.7,1.,t));
        float fade=1.-smoothstep(14.,38.,gl_FragCoord.z/gl_FragCoord.w);
        gl_FragColor=vec4(1.,.724,.242,.41*falloff*streak*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const root=new T.Group()
  root.add(new T.Mesh(geo,mat),windrows(land))
  return {root,update(t:number){time.value=t}}
}

// Wind piles sand against the edges of the processional way. Keep the
// shadowed troughs on the same grid and diagonal as the underlying slope.
function windrows(land:Land){
  const b=new Craft(),step=124/172
  for(const [cx,cz,w,d] of [[0,32,10,17],[-25,-10,15,5],[0,-21,6,10]]){
    const stride=2*w+1
    for(let j=-d;j<=d;j++)for(let i=-w;i<=w;i++){
      const x=(cx+i)*step,z=(cz-j)*step
      const edge=smooth(0,4,Math.min(w-Math.abs(i),d-Math.abs(j)))
      const k=b.positions.length/3
      b.vertex(x,land.ground(x,z),z,new T.Color(edge,0,0))
      if(i> -w&&j> -d)b.quad(k-stride-1,k-stride,k,k-1)
    }
  }
  const mat=new T.ShaderMaterial({
    uniforms:{atlas:{value:noiseAtlas()}},transparent:true,depthWrite:false,
    blending:T.MultiplyBlending,premultipliedAlpha:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec3 color;
      varying vec3 sand;
      void main(){
        sand=vec3(position.xz,color.r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 sand;
      uniform sampler2D atlas;
      void main(){
        vec2 p=sand.xy;
        vec4 drift=texture2D(atlas,p*vec2(.022,.014));
        float phase=dot(p,vec2(16.8,-4.8))+drift.r*13.+2.05*sin(p.y*2.6+.74*p.x);
        float ridges=sin(phase)+.34*sin(phase*2.-.83);
        float lee=smoothstep(.29,1.31,ridges);
        float ripple=lee*(1.-smoothstep(1.,3.,fwidth(phase)));
        float patchiness=smoothstep(.32,.75,drift.g+.42*(drift.b-.5));
        float shade=sand.z*(.047+.16*ripple)*patchiness;
        gl_FragColor=vec4(1.-shade*vec3(.51,.91,1.19),1.);
      }`,
  })
  const mesh=b.mesh(mat,false)
  mesh.name='Windrows'
  return mesh
}
