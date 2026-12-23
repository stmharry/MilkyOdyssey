import * as T from 'three'
import { Craft, cos, random, sin, TAU } from '../../../art/landmarks/craft.ts'
import { tint } from '../../../art/mesh.ts'
import { smooth } from '../../../engine/math.ts'
import type { Land, Wall } from '../../valley.ts'

// Sandstone cross section. Thin seams stand proud of the wind-cut bowl
// below each ledge. The winding striations carry around the whole outcrop.
const strata=[
  [-.41,.94,0x853f39],[.04,1,0xa34c32],[.12,.97,0xbf5934],[.17,.91,0xd58047],
  [.24,.88,0xffbd6c],[.25,.85,0x9d4330],[.29,.81,0xb85036],[.44,.74,0xd57849],
  [.48,.83,0xac4431],[.52,.93,0xce5732],[.535,.94,0xffba62],[.59,.9,0xda7041],
  [.62,.79,0xc45931],[.77,.73,0xa04a39],[.8,.8,0xc96541],[.82,.8,0xf4965b],
  [.85,.78,0xd5713e],[.94,.82,0xed9658],[.965,.8,0xffc580],[1,.7,0xffdb9b],[1.01,.02,0xf4b76a],
]
export function sandstone(land:Land,walls:Wall[]){
  // Batch by compass sector so out-of-view cliff faces can be culled
  // independently in the main and shadow passes.
  const sectors=Array.from({length:8},()=>new Craft()),rng=random(2523)
  function bluff(x:number,z:number,r:number,h:number,near=true){
    const b=sectors[Math.floor(8*(Math.atan2(x,z)/TAU+1))%8]
    const y=land.ground(x,z),phase=rng(0,TAU),lean=rng(-.12,.12)
    const sides=near?14:11
    const rows=strata.length-1
    b.rings(rows,sides,(v,_,a)=>{
      const [t,w]=strata[Math.round(v*rows)]
      const fold=sin(2*a+phase)+.61*sin(5*a+t*2)+.43*cos(7*a-t)
      const radius=r*w*(1+.081*fold+.044*sin(a*3+t*6))
      const fault=h*(.042*sin(a+t+phase)+.019*cos(3*a-t*3))*w
      return [x+radius*sin(a)+r*lean*t,y+t*h+fault,z+radius*cos(a)+.077*r*t]
    },(_,__,___,v,u)=>{
      const streak=.92+.13*sin(u*TAU*3+phase)+.07*cos(u*TAU*7+v*4)
      return tint(strata[Math.round(v*rows)][2],streak*(.71+.29*v))
    })
    const edge=b.positions.length/3-sides
    b.vertex(x+r*lean,y+h*1.01,z+.077*r,0xf4b76a)
    for(let i=0;i<sides;i++)b.indices.push(edge+i,edge+(i+1)%sides,edge+sides)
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
  for(const sector of sectors)root.add(sector.mesh(stone))
  return {root}
}

// Ground-hugging sand tails. The geometry is fixed to the dune profile.
// Advect the crest and its smaller trailing wisps along each curved strip.
export function powderWind(land:Land){
  const rng=random(127),b=new Craft(),motion:number[]=[],steps=14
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
  root.add(new T.Mesh(geo,mat))
  return {root,update(t:number){time.value=t}}
}
