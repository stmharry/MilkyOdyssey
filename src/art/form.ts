import * as T from 'three'
import { clamp, mix, smooth } from '../engine/math.ts'
import { MeshBuilder } from './mesh.ts'
import { contour } from './contour.ts'

export const shoulder=.358, shoulderY=1.508, shoulderZ=-.006
export const upper=.409, lower=.387, legWidth=.247, rest=.844
const sine=Math.sin(rest),cosine=Math.cos(rest)

// The fourth coordinate shifts a section towards the toes. In profile the
// crown leads the shoulders, while the centre of the back sits low and wide.
type Row = [number,number,number,number]
const yellow:Row[]=[
  [.58,.001,.001,-.024],[.626,.22,.24,-.013],[.70,.348,.349,.003],
  [.817,.451,.461,.009],[1.015,.531,.524,.04],[1.187,.521,.501,.045],
  [1.37,.469,.443,.044],[1.518,.408,.373,.058],[1.68,.353,.315,.067],
  [1.785,.306,.271,.124],[1.907,.267,.244,.176],[2.026,.263,.255,.214],
  [2.12,.24,.232,.234],[2.185,.201,.204,.228],[2.236,.148,.153,.226],
  [2.267,.085,.091,.221],[2.282,.002,.002,.22],
]
const rose:Row[]=[
  [.583,.001,.001,-.042],[.628,.228,.245,-.032],[.69,.365,.358,-.019],
  [.834,.475,.464,-.008],[1.016,.529,.518,.004],[1.24,.486,.51,.012],
  [1.396,.434,.431,.026],[1.556,.399,.354,.044],[1.69,.342,.293,.068],
  [1.807,.283,.245,.116],[1.934,.247,.206,.161],[2.043,.247,.236,.199],
  [2.124,.231,.223,.215],[2.184,.197,.193,.224],[2.246,.138,.148,.221],
  [2.27,.075,.085,.22],[2.283,.002,.002,.22],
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
  const m=new MeshBuilder(),skin=new T.Color(pink?0xfa95b1:0xffcf47)
  const tips=new T.Color(pink?0x52473b:0x716337)
  const color=skin.clone(),paints=new T.Color()
  let prevY=-3,rx=0,rz=0,cz=0,along=0,sideward=0,arm=0,foot=0
  // Signed distances to the torso and tapered limbs in the bind pose.
  // Broad blending at the shoulder, narrow contact in the armpit.
  function field(x:number,y:number,z:number,weights=false) {
    if(y!==prevY){
      rx=section(rows,y,1);rz=section(rows,y,2);cz=section(rows,y,3);prevY=y
    }
    const ox=Math.abs(x)
    const core=(Math.sqrt((x/rx)**2+((z-cz)/rz)**2)-1)*Math.min(rx,rz)
    let distance=y<rows[0][0]||y>rows[rows.length-1][0]?1:core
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
          const end=z-(.196-.03*Math.abs(toe))
          const pad=.059*(Math.sqrt((gap/.057)**2+(end/.136)**2+((y-.047)/.055)**2)-1)
          sole=blend(sole,pad,.003+.031*(1-smooth(.15,.262,z)))
        }
        leg=blend(leg,Math.max(sole,.002-y),.071)
      }
      if(weights)foot=smooth(-.12,.12,distance-leg)
      distance=blend(distance,leg,.134)
    }
    if(y>.55&&y<1.876&&ox>.155){
      const u=(ox-shoulder)*sine+(shoulderY-y)*cosine
      const v=(ox-shoulder)*cosine-(shoulderY-y)*sine
      const axis=Math.max(-.01,Math.min(upper+lower+.038,u))
      const radius=(pink?.128:.131)-.015*smooth(.025,.36,u)+
        (pink?-.004:.005)*smooth(.395,.55,u)-(pink?.03:.049)*smooth(.548,.81,u)
      const limb=Math.sqrt(v*v+((z-shoulderZ)/1.075)**2+(u-axis)**2)-radius
      const round=.041+.152*(1-smooth(-.05,.284,u))
      if(weights){
        along=u;sideward=v
        arm=smooth(-round,round,distance-limb)*smooth(-.132,.185,u)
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
      const hinge=x<0?15:16
      if(along<upper){b=hinge;v=smooth(.266,upper,along)}
      else if(along<.546){a=hinge;v=smooth(upper,.546,along)}
      else {a++;b++;v=smooth(.546,.807,along)}
      const inside=1-smooth(-.093,.025,sideward)
      const cuff=smooth(.65,.855,along)
      paints.copy(skin).lerp(tips,cuff).multiplyScalar(1-.174*inside)
      color.lerp(paints,arm)
    }else if(foot>0){
      a+=3;b+=3;reach=foot
      v=1-smooth(.287,.557,y)
      if(y<.254){a++;b++;v=1-smooth(.133,.242,y)}
      const shade=.79+.21*smooth(.16,.37,Math.abs(x))
      const groove=Math.abs(Math.abs(Math.abs(x)-legWidth)-.041)
      const line=(1-smooth(.005,.023,groove))*smooth(.16,.238,z)*(1-smooth(.115,.16,y))
      const contact=1-.18*(1-smooth(.012,.085,y))-.74*line
      color.lerp(paints.copy(tips).lerp(skin,smooth(.126,.296,y)).multiplyScalar(shade*contact),foot)
    }
    m.vertex(x,y,z,color)
    m.bones.push(first,second,a,b)
    m.weights.push((1-t)*(1-reach),t*(1-reach),(1-v)*reach,v*reach)
  },compact)

  // A short thumb wraps around four tapered fingers. The last digits
  // converge in a closed pose while leaving distinct grooves in profile.
  for(const s of [-1,1]){
    const id=s<0?3:9
    const angle=s*rest
    const add=(x:number,run:number,z:number,w:number,h:number,d:number,curl:number)=>{
      const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle)
      const p=new T.Vector3(x*s,-run,z).applyQuaternion(q)
      q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*curl))
      m.oval([s*shoulder+p.x,shoulderY+p.y,shoulderZ+p.z],[w,h,d],tips,q,compact?8:12)
    }
    m.bind=()=>[id+2]
    for(let j=-1.5;j<2;j++)add(.002,.924-Math.abs(j)*.012,j*.039,.033,.068,.0227,-.235)
    add(-.011,.885,.071,.031,.067,.028,-.441)

  }
  const geo=m.geometry()
  forms.set(key,geo)
  return geo
}
