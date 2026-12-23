import * as T from 'three'
import { clamp, mix, smooth, TAU } from '../engine/math.ts'
import { MeshBuilder } from './mesh.ts'
import { contour } from './contour.ts'

export const shoulder=.358, shoulderY=1.508, shoulderZ=-.006
export const upper=.409, lower=.387, legWidth=.247, rest=1.202
const sine=Math.sin(rest),cosine=Math.cos(rest)
export const mouthLine=(pink:boolean)=>pink?2.009:2.01

// The fourth coordinate shifts a section towards the toes. In profile the
// crown leads the shoulders, while the centre of the back sits low and wide.
type Row = [number,number,number,number]
const yellow:Row[]=[
  [.58,.001,.001,-.024],[.626,.245,.265,-.013],[.70,.377,.374,.003],
  [.817,.479,.477,.009],[.988,.551,.541,.032],[1.16,.548,.526,.035],
  [1.37,.491,.456,.039],[1.518,.436,.383,.05],[1.68,.369,.316,.072],
  [1.785,.326,.278,.104],[1.907,.288,.254,.16],[2.026,.265,.254,.216],
  [2.12,.243,.231,.239],[2.185,.21,.204,.235],[2.236,.155,.15,.23],
]
const rose:Row[]=[
  [.583,.001,.001,-.042],[.628,.228,.245,-.032],[.69,.365,.358,-.019],
  [.834,.472,.455,-.006],[1.016,.51,.525,.022],[1.24,.487,.53,.043],
  [1.396,.422,.44,.042],[1.556,.38,.352,.047],[1.69,.329,.285,.043],
  [1.807,.272,.234,.076],[1.889,.237,.208,.105],[1.96,.234,.228,.157],[2.043,.231,.245,.19],
  [2.124,.219,.222,.221],[2.184,.188,.193,.235],[2.246,.133,.143,.241],
  [2.27,.075,.085,.242],[2.283,.002,.002,.242],
]
const blend=(a:number,b:number,k:number)=>{
  const h=Math.max(k-Math.abs(a-b),0)
  return Math.min(a,b)-h*h/(4*k)
}
function section(rows:Row[],y:number,n:number) {
  const last=rows.length-1
  let i=0
  while(i<last-1&&rows[i+1][0]<y)i++
  const a=rows[Math.max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[Math.min(last,i+2)]
  const span=c[0]-b[0],t=clamp((y-b[0])/span)
  const l=span*(c[n]-a[n])/(c[0]-a[0])
  const r=span*(d[n]-b[n])/(d[0]-b[0])
  return mix(b[n],c[n],t*t*(3-2*t))+t*(1-t)*(l*(1-t)-r*t)
}

// Immutable rest meshes are shared across the actor and the wardrobe.
const forms=new Map<number,T.BufferGeometry>()
export function bodySkin(pink:boolean,compact=false){
  const key=Number(pink)+2*Number(compact)
  const known=forms.get(key)
  if(known)return known
  const rows=pink?rose:yellow
  const m=new MeshBuilder(),skin=new T.Color(pink?0xf994b8:0xffcf39)
  const tips=new T.Color(pink?0x493b41:0x726139)
  const color=skin.clone(),paints=new T.Color()
  let prevY=-3,rx=0,rz=0,cz=0,along=0,sideward=0,arm=0,foot=0
  // Signed distances to the torso and tapered limbs in the bind pose.
  // Broad blending at the shoulder, narrow contact in the armpit.
  function field(x:number,y:number,z:number,weights=false) {
    if(y!==prevY){
      rx=section(rows,y,1);rz=section(rows,y,2);cz=section(rows,y,3);prevY=y
    }
    const ox=Math.abs(x)
    // Shape a short, broad muzzle under the eyes. Its crest and the
    // lip mark use the same vertical coordinate at both mesh densities.
    const lip=z>.3&&y>1.92&&y<2.095
      ?(pink?.033:.017)*(1-smooth(.018,.168,ox))*(1-smooth(.002,.072,Math.abs(y-mouthLine(pink)))):0
    const core=(Math.sqrt((x/rx)**2+((z-cz-lip)/rz)**2)-1)*Math.min(rx,rz)
    let distance=y<rows[0][0]||y>rows[rows.length-1][0]?1:core
    // Keep a signed distance above the crown. A hard cutoff would leave
    // the top of the head flat at the last sampled height on the coarse grid.
    if(!pink&&y>2.185){
      distance=.237*(Math.hypot(x/.26,(y-2.045)/.237,(z-.235)/.253)-1)
    }
    if(weights){arm=0;foot=0}
    if(y<.967){
      const thigh=.054+.09*smooth(.115,.565,y)+.027*smooth(.299,.643,y)
      let leg=Math.sqrt((ox-legWidth)**2+((z-.013)/1.079)**2+(y-clamp(y,.133,.746))**2)-thigh
      if(y<.257){
        // The web and heel form a single pad. Only the leading edge splits
        // into toes, so the foot reads as a broad shape at camera distance.
        const u=ox-legWidth
        const h=y-.063
        let sole=.073*(Math.sqrt((u/.13)**2+((z-.067)/.22)**2+(h/.077)**2)-1)
        for(let toe=-1;toe<=1;toe++){
          const gap=u-toe*(.075+.093*(z-.121))
          const end=z-(.215-.025*Math.abs(toe))
          const pad=.059*(Math.sqrt((gap/.057)**2+(end/.136)**2+((y-.047)/.055)**2)-1)
          sole=blend(sole,pad,.003+.031*(1-smooth(.125,.234,z)))
        }
        leg=blend(leg,Math.max(sole,.002-y),.071)
      }
      if(weights)foot=smooth(-.12,.12,distance-leg)
      distance=blend(distance,leg,.134)
    }
    if(y>.55&&y<1.876&&ox>.155){
      const u=(ox-shoulder)*sine+(shoulderY-y)*cosine
      const v=(ox-shoulder)*cosine-(shoulderY-y)*sine
      const axis=Math.max(-.01,Math.min(upper+lower+(pink?.038:.007),u))
      const radius=pink
        ?.115-.015*smooth(.025,.36,u)-.006*smooth(.395,.55,u)-.033*smooth(.548,.81,u)
        :.142-.009*smooth(.14,.41,u)+.009*smooth(.41,.539,u)-.068*smooth(.554,.827,u)
      const limb=Math.sqrt(v*v+((z-shoulderZ)/1.075)**2+(u-axis)**2)-radius
      const round=.056+.124*(1-smooth(-.05,.284,u))
      if(weights){
        along=u;sideward=v
        arm=smooth(-round-.051,round+.051,distance-limb)*smooth(-.132,pink?.226:.306,u)
      }
      distance=blend(distance,limb,round)
    }
    return distance
  }
  contour(m,field,(x,y,z)=>{
    field(x,y,z,true)
    const id=x<0?3:9
    let first=0,second=1,t=smooth(.816,1.238,y)
    if(y>1.24){first=1;second=2;t=smooth(1.518,1.909,y)}
    let a=id,b=id+1,v=0,reach=0
    const shade=.87+.13*smooth(.617,1.53,y)
    color.copy(skin).multiplyScalar(shade)
    if(arm>0){
      reach=arm
      // A bisecting joint maintains the volume of a folded elbow.
      const hinge=x<0?15:16,fore=pink?.546:.535
      if(along<upper){b=hinge;v=smooth(pink?.266:.255,upper,along)}
      else if(along<fore){a=hinge;v=smooth(upper,fore,along)}
      else {a++;b++;v=smooth(pink?.628:fore,.807,along)}
      const inside=1-smooth(-.093,.025,sideward)
      const cuff=pink?smooth(.706,.86,along):smooth(.624,.796,along)
      paints.copy(skin).lerp(tips,cuff).multiplyScalar(1-.174*inside)
      color.lerp(paints,arm)
      if(!pink)color.multiplyScalar(1-.42*arm*inside*(1-smooth(.06,.28,along)))
    }else if(foot>0){
      a+=3;b+=3;reach=foot
      v=1-smooth(.287,.557,y)
      if(y<.254){a++;b++;v=1-smooth(.133,.242,y)}
      const shade=.79+.21*smooth(.16,.37,Math.abs(x))
      const groove=Math.abs(Math.abs(Math.abs(x)-legWidth)-(.0375+.0465*(z-.121)))
      const line=(1-smooth(.003,.021,groove))*smooth(.142,.226,z)*(1-smooth(.115,.16,y))
      const contact=1-.18*(1-smooth(.012,.085,y))-.88*line
      color.lerp(paints.copy(tips).lerp(skin,smooth(.117,.267,y)).multiplyScalar(shade*contact),foot)
    }
    m.vertex(x,y,z,color)
    m.bones.push(first,second,a,b)
    m.weights.push((1-t)*(1-reach),t*(1-reach),(1-v)*reach,v*reach)
  },compact)

  // A soft palm flows into the wrist. The fingers share a broad root that
  // tapers towards the little finger. In the palm frame +Z follows the
  // index finger's side of either hand. Curl inwards around the abdomen.
  const grips:{start:number;closed:number[];first:number;last:number}[]=[]
  for(const s of [-1,1]){
    m.bind=()=>[s<0?5:11]
    const cast=(x:number,u:number,z:number):[number,number,number]=>
      [s*(shoulder+u*sine)+x*cosine,shoulderY-u*cosine+s*x*sine,shoulderZ+z]
    const sides=compact?8:12
    m.rings(compact?5:8,sides,(v,_,a)=>{
      const run=.863+.072*Math.cos(Math.PI*v)
      const bulge=Math.sin(Math.PI*v)
      return cast(.067*bulge*Math.sin(a),run,.086*bulge*Math.cos(a)-.002)
    },(_,__,___,v)=>paints.copy(tips).multiplyScalar(.78+.22*smooth(.12,.49,v)))
    const closed:number[]=[]
    const fingers={start:m.positions.length,closed,first:m.indices.length,last:0}
    grips.push(fingers)
    for(let j=0;j<5;j++){
      const thumb=j===4
      const end=(pink?[.952,.979,.991,.99,.913]:[.947,.971,.983,.997,.881])[j]
      const spread=[-.071,-.03,.013,.055,pink?.116:.119][j]
      const base=thumb?.039:(j-1.7)*.027
      const width=[.023,.025,.026,.026,.032][j]
      m.rings(compact?6:9,sides,(v,_,a)=>{
        const t=.5+.5*Math.cos(v*Math.PI)
        const radius=width*Math.min(1,(thumb?1.68:1.38)*Math.sin(v*Math.PI))*(1.16-.21*t)
        const run=mix(thumb?.824:.851,end,t)
        const curl=(pink?.052:.03-.004*j)*t*t
        const x=thumb?.012+(pink?.013:.024)*t:.012-curl
        const z=mix(base,spread,t*(2-t))
        // Roll each tip around its last joint. As the grip closes the
        // thumb crosses the index finger and holds it against the palm.
        const normal=radius*1.32*Math.sin(a),lateral=radius*Math.cos(a)
        const pivot=(end-.851)/2.64
        const arc=2.64*t,axis=pivot+s*normal
        closed.push(...(thumb?
          cast(s*(.012-.103*t)+normal,.824+.089*t*(2-t),.029+.056*Math.sin(Math.PI*t)-.051*t+lateral):
          cast(s*(.012-pivot+axis*Math.cos(arc)),.851+axis*Math.sin(arc),z+lateral)))
        return cast(x*s+normal,run,z+lateral)
      },(_,__,___,v,u)=>{
        const flank=Math.abs(Math.cos(u*TAU))
        const groove=(1-smooth(.05,.27,v))*.38+smooth(.46,.96,v)
        const ao=(thumb?.35:.7)*smooth(.42,.98,flank)
        return paints.copy(tips).multiplyScalar((1-.5*groove)*(1-ao))
      })
    }
    fingers.last=m.indices.length
  }
  const geo=m.geometry()
  // Relative targets keep the hand silhouettes consistent in the colour,
  // contact and shadow passes. Recompute only the small bent finger patches.
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[]
  geo.morphAttributes.normal=[]
  const normals=geo.getAttribute('normal').array
  for(const {start,closed,first,last} of grips){
    const folded=new T.BufferGeometry()
    folded.setAttribute('position',new T.Float32BufferAttribute(closed,3))
    folded.setIndex(m.indices.slice(first,last).map(k=>k-start/3))
    folded.computeVertexNormals()
    const next=folded.getAttribute('normal').array
    const pos=new Float32Array(m.positions.length),dir=new Float32Array(m.positions.length)
    for(let j=0;j<closed.length;j++){
      pos[start+j]=closed[j]-m.positions[start+j]
      dir[start+j]=next[j]-normals[start+j]
    }
    geo.morphAttributes.position.push(new T.BufferAttribute(pos,3))
    geo.morphAttributes.normal.push(new T.BufferAttribute(dir,3))
    folded.dispose()
  }
  forms.set(key,geo)
  return geo
}
