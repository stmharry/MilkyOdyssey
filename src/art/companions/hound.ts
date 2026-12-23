import { Color } from 'three'
import { decay, mix, smooth, TAU } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import { Rig, sides, wash } from './rig.ts'

const { abs, cos, sin, max, sqrt, PI } = Math
const gold=0xe6c660, olive=0x60562d
const cream=new Color(0xfbe8bf)
const faceZ=.927, neckZ=.512, columns=80

function underside(x:number,y:number,z:number) {
  return (1-smooth(.59,.97,y))*(1-smooth(.21,.47,abs(x)))*smooth(-.76,.53,z)*smooth(.233,.432,y)
}

// Horizontal slices from the underside to the crown. Allow the rump to
// fall away behind the shoulders without pulling the face back with it.
// The last two values are the half aperture and depth of the laugh.
type Slice=[y:number,width:number,front:number,back:number,gap?:number,depth?:number]
const slices:Slice[]=[
  [.815,.514,.93,-1.05],
  [.882,.515,.951,-1.052],[.934,.501,.953,-1.04],[.986,.49,.947,-1.021],
  [1.031,.477,.939,-.998,.215],[1.074,.463,.932,-.967,.211],[1.119,.448,.925,-.913,.195],
  [1.15,.438,.922,-.873,.173],[1.181,.431,.921,-.81,.146],
  [1.22,.423,.922,-.713,.099],[1.237,.42,.925,-.649,.068],
  [1.245,.419,.927,-.608,.046],[1.249,.418,.928,-.583,.034,.008],
  [1.254,.417,.929,-.553,.049,.045],[1.266,.416,.929,-.48,.079,.111],
  [1.284,.413,.929,-.349,.1,.155],[1.308,.409,.929,-.232,.123,.181],
  [1.338,.405,.929,-.132,.143,.192],[1.38,.398,.928,-.043,.165,.2],
  [1.426,.39,.927,.026,.185,.21],[1.48,.382,.927,.075,.203,.205],
  [1.528,.377,.927,.104,.219,.191],[1.552,.375,.927,.113,.224,.155],
  [1.563,.374,.927,.117,.224,.094],[1.57,.373,.927,.119,.221,.048],
  [1.575,.373,.928,.12,.216,.012],[1.58,.372,.928,.121,.207],
  [1.59,.371,.927,.123],[1.624,.368,.922,.128],[1.68,.362,.913,.137],
  [1.738,.354,.9,.149],[1.788,.343,.882,.166],[1.832,.327,.861,.185],
  [1.875,.306,.836,.21],[1.918,.277,.803,.242],[1.955,.241,.764,.282],
  [1.988,.195,.715,.33],[2.012,.14,.658,.385],[2.027,.076,.595,.447],
  [2.033,.001,.522,.52],
]

function coat(r:Rig) {
  r.at(r.body)
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  const fur=wash(gold,0xf1d96c,1.24,.81)
  const throat=wash(0x270e15,0x10070d,1.24,.15)
  // Keep extra columns at the corners even in the compact index buffer.
  const rows=slices.length-1
  let turn=0,inside=0
  r.bind=()=>[body,head,turn]
  r.rings(rows,columns,(v,u,a)=>{
    const [y,rx,front,back,gap=.217,depth=0]=slices[Math.round(v*rows)]
    const col=Math.round(Math.min(u,1-u)*columns)
    const edge=Math.asin(Math.min(.69,gap/rx))
    const corner=.975
    const angle=col<12?edge*.95*col/12:col<=16?edge*(.95+.025*(col-12)):
      col<=24?mix(edge*1.05,corner,(col-16)/8):mix(corner,PI,(col-24)/16)
    const b=mix(Math.min(a,TAU-a),angle,smooth(1.014,1.225,y)*(1-smooth(1.59,1.787,y)))
    const x=rx*sin(b)*(u>.5?-1:1), d=.5-.5*cos(b)
    const length=front-back
    const z=front-length*d+max(0,length-.7)*d*(1-d)*.78*smooth(.934,1.37,y)
    turn=mix(smooth(.935,1.686,y),smooth(.821,1.253,y),smooth(-.121,.675,z))
    inside=depth>0&&col<=14?1:0
    const inset=depth*(1-smooth(7,15,col))+.009*inside
    const smile=.013*(x/.22)**2*(1-smooth(.22,.34,abs(x)))*smooth(1.49,1.565,y)*(1-smooth(1.59,1.67,y))
    const chin=.004*(1-smooth(.02,.151,abs(y-1.236)))*(1-smooth(.04,.22,abs(x)))*smooth(.57,.87,z)
    return [x,y+smile,z-inset+chin]
  },(x,y,z)=>{
    if(inside)return throat(x,y)
    const cheek=(1-smooth(.12,.292,abs(y-1.454)))*(1-smooth(.19,.29,abs(x)))*smooth(.59,.75,z)
    const fold=(1-smooth(.01,.082,abs(y-1.715)))*(1-smooth(.055,.148,abs(abs(x)-.218)))*smooth(.58,.72,z)
    return fur(x,y).lerp(cream,underside(x,y,z)).multiplyScalar(1-.156*cheek-.293*fold)
  })
  r.coat(0,'fur')
}

function laugh(r:Rig) {
  r.at(r.head)
  const eyes=r.positions.length
  for(const s of sides) {
    // Squeezed lids curve back around the temples. Taper both ends.
    r.rings(18,8,(v,_,a)=>{
      const k=2*v-1, x=s*.212+.093*k
      const y=1.73+.03*(1-k*k)
      const z=.9-.375*(1-sqrt(1-(x/.354)**2))-.31*(y-1.738)
      const w=sqrt(1-k*k)
      return [x,y-.017*w*sin(a),z+.006+.018*w*cos(a)]
    },0x200e12)
  }
  r.coat(eyes,'ink')

  // Broad incisors, with the last teeth receding into the corners.
  const teeth=r.positions.length, enamel=new Color()
  for(const s of sides)for(const upper of [true,false]){
    const row=upper?
      [[.032,.034,1.562],[.091,.027,1.565],[.139,.023,1.572],[.179,.018,1.587]]:
      [[.026,.027,1.286],[.069,.02,1.298],[.101,.016,1.325],[.121,.012,1.349]]
    for(const [x,w,y] of row){
      const z=faceZ-(upper?.052:.064)-1.73*x*x
      const h=upper?.039:.014
      r.rings(8,12,(v,_,a)=>{
        const k=sin(PI*(v-.5)), size=max(0,1-k**4)**.25
        const dx=w*size*sin(a)
        return [s*x+dx,y+h*k+(upper?.12:1.16)*x*dx*s*6,z+.027*size*cos(a)-s*3*x*dx]
      },(_,y)=>enamel.set(upper?0xfff6e6:0xf1dace).multiplyScalar(
        (upper?1-.71*smooth(1.534,1.584,y):.68)*(1-.57*smooth(.086,.192,x))))
    }
  }
  r.coat(teeth,'enamel')
  const tongue=r.positions.length
  r.oval([0,1.297,.774],[.118,.039,.059],wash(0x56212d,0x933e48,1.299,.056),undefined,20)
  r.coat(tongue,'leather')
  // A horizontal .052-radius grip just touches both corners here.
  r.joint('bite',[0,1.427,.932])
}

function chuckle(t:number) {
  const phase=t%5.6
  const burst=smooth(3.94,4.21,phase)-smooth(4.46,4.92,phase)
  return burst*sin(23*t)
}

function ears(r:Rig) {
  const start=r.positions.length
  for(const s of sides){
    const ear=r.joint('ear.'+s,[s*.27,1.91,neckZ])
    // A folded ribbon, dark beneath the fold, broadest at its bend.
    const shade=wash(0x756b4b,0x968965,1.675,.47)
    r.rings(26,20,(v,_,a)=>{
      const bend=PI*v
      const x=.139+.371*v+.016*sin(bend)
      const y=1.808+.296*sin(bend)-.098*v*v
      const dx=.371+.016*PI*cos(bend),dy=.296*PI*cos(bend)-.196*v
      const thick=.047+.092*smooth(.417,.753,v)
      const f=thick*sqrt(1-v**5)*cos(a)/Math.hypot(dx,dy)
      const width=(.11+.075*sin(bend))*sqrt(1-v**6)
      return [s*(x+f*dy),y-f*dx,neckZ+.078*v-s*width*sin(a)]
    },(x,y,z,v,u)=>shade(x,y).multiplyScalar(.16+.84*smooth(-.59,.1,-cos(TAU*u))))
    r.motion(({t,run,step,air,talk})=>{
      ear.rotation.set(.26*run+.16*air+.07*run*cos(2*step-.7*s),0,
        s*(.028*sin(4*t+s)+.075*run+.058*talk+.05*chuckle(t-.064)*(1-run)))
    })
  }
  r.coat(start,'fur')
}

function tail(r:Rig) {
  const start=r.positions.length
  const wag=r.joint('wag',[0,1.035,-.88],r.body)
  const base=r.bind!(0,0)[0]
  const tip=r.joint('tip',[0,1.31,-1.259],wag)
  const end=r.bind!(0,0)[0]
  r.bind=(_,v)=>[base,end,smooth(.36,.91,v)]
  r.rings(24,16,(v,_,a)=>{
    const angle=-1.936+2.906*v
    const w=(.094-.044*v*v)*sqrt(1-v**11)
    return [-w*sin(a),1.362+(.416+w*cos(a))*sin(angle),-.948-(.484+w*cos(a))*cos(angle)]
  },wash(gold,0xf0cd63,.99,.61))
  r.coat(start,'fur')
  r.motion(({t,run,talk,step})=>{
    const beat=t*5.7, swing=.19+.26*run+.17*talk
    wag.rotation.set(.049*cos(beat*2)+.066*run*cos(step*2)+.052*chuckle(t-.106)*(1-run),.12*sin(beat),swing*sin(beat))
    tip.rotation.z=.72*swing*sin(beat-.91)
  })
}

// One quarter of the belly grows out of each ankle. Its outside edge
// joins the chest ring. The other two edges meet the neighbouring legs.
function leg(r:Rig,s:number,front:boolean,seams:number[]) {
  const x=s*(front?.346:.317), z=front?.626:-.756
  r.at(r.body)
  const body=r.bind!(0,0)[0]
  const paw=r.joint((front?'hand.':'boot.')+s,[x,.087,z],r.body.parent!)
  const foot=r.bind!(0,0)[0]
  let weight=0
  r.bind=()=>[foot,body,weight]
  const start=r.positions.length
  const fur=wash(0xa68543,gold,.015,.178)
  const rows=18, cols=48, sign=front?1:-1
  const sole=[
    [.001,.003,.003,.041],[.003,.096,.113,.039],[.022,.117,.135,.034],
    [.079,.127,.145,.021],[.163,.133,.151,0],[.269,.143,.158,-.021],
  ]
  r.rings(rows,cols,(v,u)=>{
    const j=Math.round(v*rows), i=Math.round((s===sign?u:1-u)*cols)%cols
    const a=i<20?mix(-.76,2.15,i/20):mix(2.15,TAU-.76,(i-20)/28)
    const dx=s*sin(a), dz=sign*cos(a)
    if(j<sole.length){
      const [y,w,d,shift]=sole[j]
      weight=smooth(.132,.766,y)
      return [x+w*dx,y,z+d*dz+shift]
    }
    const t=(j-5)/(rows-5)
    const arc=i<=20?i/20:i<=34?(34-i)/14:(i-34)/14
    const h=arc*PI/2
    const tx=i>34?0:s*.514*sin(h)
    const tz=-.06+(i<=20?cos(h):i<=34?0:sin(h))*sign*.99
    const ty=i<=20?.815:.815-(i>34?.54:.516)*Math.pow(max(0,cos(h)),.58)
    const inner=smooth(0,.31,.815-ty)
    const bulge=sin(PI*t)
    const y=mix(.269,ty,t)+.016*inner*bulge
    weight=mix(smooth(.132,.766,y),1,smooth(.05,1,t))
    const w=smooth(.21,.996,t)
    if(j===rows)seams.push(r.positions.length/3)
    return [mix(x+.143*dx,tx,w)+dx*.037*bulge,y,
      mix(z-.021+.158*dz,tz,w)+(.034*dz+(front?-.024:.019))*bulge]
  },(x,y,z)=>{
    const bib=underside(x,y,z)
    return fur(x,y).lerp(cream,bib)
  })
  r.at(paw)
  const toe=new Color()
  for(const i of [-1,0,1]){
    r.oval([x+.081*i,.077,z+.189-.031*i*i],[.067,.077,.12],(_,y,d)=>
      toe.set(olive).lerp(fur(0,y),.57*(1-smooth(.09,.21,d-z))).multiplyScalar(
        .54+.46*smooth(0,.077,y)),undefined,14)
  }
  r.coat(start,'fur')
  // Opposing pairs move together. Ease the swing through the air but
  // keep the speed of the loaded paw nearly constant along the ground.
  const diagonal=front?s:-s
  r.motion(({run,step,air,action,punch,climb})=>{
    const phase=diagonal*sin(step), lift=max(0,phase)**2*run
    const stride=diagonal*cos(step)
    const travel=run*(.252*stride+.076*stride**3)
    const reach=front?action*(s*punch<0?.15:1):0
    paw.position.set(x+s*(.071*air+.095*reach),.087+.184*lift+.583*reach+air*(front?.27:.176),
      z-travel+.49*reach+air*(front?.225:-.19))
    paw.rotation.x=.248*lift-.81*reach-.24*air
    if(climb!==undefined){
      paw.position.y=(front?.396:.27)+.144*diagonal*cos(climb)
      paw.position.z=z+diagonal*.22*sin(climb)+(front?.29:0)
      paw.rotation.x=-.58
    }
  })
}

export function dogArt():Actor {
  const r=new Rig('dog',.774)
  r.head=r.joint('head',[0,1.256,neckZ],r.body)
  coat(r)
  laugh(r)
  ears(r)
  tail(r)
  const seams=Array.from({length:columns},(_,i)=>i)
  for(const s of sides)for(const front of [false,true])leg(r,s,front,seams)
  let lastLine=-Infinity, lastTime=0, turn=0
  r.motion(({t,run,step,air,action,talk,charge,climb})=>{
    const quiet=climb===undefined?(1-run)*(1-air)*(1-action)*(1-charge):0
    if(talk>.04)lastLine=t
    const phase=t%5.6
    const glance=smooth(3.249,3.708,phase)-smooth(4.84,5.56,phase)
    const laugh=quiet*chuckle(t)
    turn=mix(turn,quiet*.52*glance*smooth(.36,.95,t-lastLine),decay(16,t-lastTime))
    lastTime=t
    r.head.rotation.y+=turn
    r.head.rotation.x+=.065*laugh-.044*talk+.062*run
    r.body.position.y+=.032*laugh-.043*run*sin(step)**2
    // The long rump would pass below the hind paws on a steep climb.
    if(climb!==undefined)r.body.rotation.x=-.602
    else r.body.rotation.x+=.035*laugh-.117*run
    r.body.rotation.z+=.025*run*cos(step)
  })
  blendSeams(r,seams)
  return r.finish(.78)
}

// Relax adjacent triangles together across the four quarter seams. Keep
// duplicate edge vertices coincident so the compact rings join up too.
function blendSeams(r:Rig,seams:number[]) {
  const p=r.positions, index=r.indices
  const groups=new Map<string,number>()
  const ids=new Map<number,number>()
  for(const i of seams){
    const key=p.slice(i*3,i*3+3).map(n=>Math.round(n*1e5)).join()
    const id=groups.get(key)??i
    groups.set(key,id)
    ids.set(i,id)
  }
  const edges:number[]=[]
  const n=p.length/3, degree=new Uint8Array(n), delta=new Float64Array(p.length)
  for(let i=0;i<index.length;i+=3){
    for(let k=0;k<3;k++){
      const a=ids.get(index[i+k])??index[i+k]
      const b=ids.get(index[i+(k+1)%3])??index[i+(k+1)%3]
      if(p[3*a+1]<.205||p[3*a+1]>1.014)continue
      degree[a]++
      edges.push(a,b)
    }
  }
  for(let pass=0;pass<12;pass++){
    delta.fill(0)
    for(let i=0;i<edges.length;i+=2){
      const a=3*edges[i],b=3*edges[i+1]
      delta[a]+=p[b]-p[a]
      delta[a+1]+=p[b+1]-p[a+1]
      delta[a+2]+=p[b+2]-p[a+2]
    }
    for(let i=0;i<n;i++){
      if(!degree[i])continue
      const y=p[i*3+1]
      const blend=.81*smooth(.205,.396,y)*(1-smooth(.76,1.014,y))/degree[i]
      for(let k=0;k<3;k++)p[3*i+k]+=delta[3*i+k]*blend
    }
  }
  for(const [i,id] of ids)for(let k=0;k<3;k++)p[3*i+k]=p[3*id+k]
}
