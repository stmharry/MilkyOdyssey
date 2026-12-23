import * as T from 'three'
import {clamp,decay,mix,smooth} from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import {tailClearance} from './tail-clearance.ts'
import { Rig, sides } from './rig.ts'

const {abs,cos,sin,max}=Math
const amber=0xffbe2e,topaz=0xffca3c,peat=0x665122
const hip=.602,neck=2.794

/** The chin, long throat and hips are a single surface. Drive the turn
 * gradually down the neck so even the pale bib stretches with the gaze. */
function spine(r:Rig){
  r.at(r.body)
  const low=r.bind!(0,0)[0]
  r.at(r.head)
  const high=r.bind!(0,0)[0]
  r.bind=y=>[low,high,smooth(2.079,neck,y)]
  const p=new T.Color(),lower=new T.Color(amber),upper=new T.Color(topaz),cream=new T.Color(0xffdb99)
  r.lathe([
    [.281,.005,.008,-.017],[.333,.121,.143,-.026],[.456,.214,.225,-.017],
    [.603,.267,.274,-.014],[.829,.282,.293,.009],[1.148,.256,.274,.034],
    [1.498,.233,.249,.037],[1.833,.209,.22,.021],[2.101,.184,.188,-.006],
    [2.383,.179,.173,-.029],[2.569,.187,.177,-.032],[2.726,.205,.198,-.012],
    [2.808,.218,.215,.011],[2.861,.227,.251,.044],[2.908,.238,.266,.056],
    [2.959,.241,.257,.051],[3.033,.233,.231,.046],[3.104,.204,.197,.04],
    [3.165,.15,.146,.04],[3.205,.083,.081,.04],[3.22,0,0,.04],
  ],(_x,y,_z,_,u)=>{
    const bib=smooth(.34,.657,y)*smooth(2.853,2.761,y)
    const edge=.098+.016*sin(y*2.61)-.012*smooth(1.837,2.8,y)
    const stripe=bib*smooth(edge+.031,edge-.032,Math.min(u,1-u))
    return p.copy(lower).lerp(upper,smooth(.165,3.21,y)).lerp(cream,stripe)
  },28)
  r.coat(0,'fur')
  r.motion(({t,step,run,talk,air,charge,action,climb,finishing})=>{
    const {body,head}=r
    // The upturned end of the tail meets a low boss jewel. Both feet
    // pivot in place, then unwind after the impact.
    body.parent!.rotation.y=finishing?.491*charge-2.856*action:0
    // The legs are short and busy. The eyes arrive with almost no bob.
    body.position.y=hip+.006*sin(t*1.66)+.027*run*sin(step)**2-.072*charge-.037*action+.004*talk
    body.rotation.x=climb!==undefined?-.104:.099*run+.065*air+.202*charge+.119*action
    body.rotation.y*=.66
    body.rotation.z=.006*sin(1.83*t)+.025*run*cos(step)+.014*charge
    head.rotation.x=.44*head.rotation.x-.53*body.rotation.x
    head.rotation.z=.178*head.rotation.z-.7*body.rotation.z
    head.rotation.y-=.42*body.rotation.y
    if(finishing)head.rotation.y+=.917*action
  })
}

// Convex green discs sit tangent to the skull. Both pupils look just past
// the viewer. No expressive brow or eye highlights break the long stare.
function face(r:Rig,s:number){
  r.at(r.head)
  const ear=r.positions.length
  const dish=[[0,.002],[.033,.002],[.05,.021],[.055,.036],[.062,.039],[.068,.029],[.069,-.001],[.057,-.033],[.037,-.052],[0,-.056]]
  r.rings(dish.length-1,16,(v,_,a)=>{
    const [w,d]=dish[Math.round(v*(dish.length-1))]
    const x=w*sin(a),y=w*cos(a)
    return [s*.191+.881*x+s*.473*d,3.15+.98*y+.199*d,.035-s*.474*x+.854*d-.169*y]
  },(_,__,___,v)=>v<.16?0xc27a20:v<.326?0xeaa02a:topaz)
  r.coat(ear,'fur')

  const point:Point=[s*.155,3.059,.201]
  const start=r.positions.length
  const lid=r.joint('blink.'+s,point)
  const rim=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,point,lid)
  const pupil=r.bind!(0,0)[0]
  const lens:[[number,number,number],...[number,number,number][]]=[
    [0,.032,0x191719],[.034,.029,0x181519],[.04,.027,0x171416],
    [.041,.026,0xa3c85a],[.053,.022,0x98c653],[.067,.014,0x80ab4b],
    [.073,.01,0x456738],[.076,.005,0x393d1f],[.073,-.019,0xc0832a],
  ]
  r.bind=(_,v)=>[pupil,rim,smooth(.38,.78,v)]
  r.rings(lens.length-1,24,(v,_,a)=>{
    const [w,d]=lens[Math.round(v*(lens.length-1))]
    return [point[0]+w*sin(a),point[1]+w*cos(a),point[2]+d]
  },(_,__,___,v)=>lens[Math.round(v*(lens.length-1))][2])
  r.coat(start,'ink')
  r.motion(({t,glance})=>{
    lid.rotation.set(-.245,.783*s,0,'YXZ')
    const shut=smooth(.093,.012,abs(t%5.63-3.16))
    lid.scale.set(1,1-.965*shut,1-.48*shut)
    gaze.position.set(.013*s+.009*glance,-.006,.001)
  })
}

function lip(r:Rig){
  const mouth=r.joint('mouth',[0,2.943,.321])
  const start=r.positions.length
  r.rings(14,6,(v,_,a)=>{
    const k=2*v-1,w=.0057-.0047*k*k
    return [.112*k,2.943-.006*k*k-w*sin(a),.319-.031*k*k+.004*cos(a)]
  },0x332117)
  r.coat(start,'ink')
  r.motion(({talk})=>{
    mouth.scale.y=1+1.71*talk
  })
}

function arm(r:Rig,s:number){
  const start=r.positions.length
  const shoulder=r.joint('arm.'+s,[s*.161,2.264,0],r.body)
  const upper=r.bind!(0,0)[0]
  const elbow=r.joint('elbow.'+s,[s*.222,1.953,.027],shoulder)
  const lower=r.bind!(0,0)[0]
  const hand=r.joint('hand.'+s,[s*.196,1.742,.204],elbow)
  const palm=r.bind!(0,0)[0]
  const c=new T.Color(),sun=new T.Color(topaz),brown=new T.Color(peat)
  r.bind=y=>y>1.861?[upper,lower,smooth(2.049,1.885,y)]:[lower,palm,smooth(1.807,1.681,y)]
  r.lathe([
    [1.611,.016,.027,.232,s*.173],[1.634,.049,.049,.232,s*.175],[1.659,.061,.057,.229,s*.18],
    [1.704,.067,.065,.222,s*.185],[1.764,.068,.077,.196,s*.201],
    [1.853,.069,.082,.109,s*.214],[1.935,.071,.077,.042,s*.221],
    [2.042,.071,.078,.009,s*.211],[2.162,.07,.074,.003,s*.185],
    [2.276,.061,.065,-.006,s*.137],[2.35,.018,.036,-.028,s*.117],
  ],(_,y)=>c.copy(brown).lerp(sun,smooth(1.616,1.822,y)**1.75),14)
  r.at(hand)
  const pads=r.positions.length
  for(let i=-1;i<=1;i++){
    const x=s*(.172+.037*i)
    r.oval([x,1.644+.014*abs(i),.237-.008*i],[.028,.058,.039],peat,[-.054,.039,s*.128],12)
  }
  r.coat(start,'fur')
  r.coat(pads,'leather')
  // The seals are effects of the barrier cast. Keep the silhouette bare
  // through idle, the quest conversation, running and ordinary portraits.
  const seal=r.joint('barrier.'+s,[s*.186,1.595,.236],hand)
  const guard=r.positions.length
  r.ring([s*.186,1.579,.236],.157,.014,0x81eee6,[Math.PI*.5,0,0],14)
  r.coat(guard,'enamel')
  r.prop(guard)
  r.motion(({t,step,punch,run,air,charge,action,glide,finishing})=>{
    const push=finishing?0:action*(punch*s<0?.047:1)
    shoulder.rotation.set(.015*sin(t*1.71+s)+.33*s*run*cos(step)-.31*air+.296*charge-1.216*push,
      .045*s*charge,s*(.093*run+.23*air+glide*.99+.281*charge+.175*push))
    elbow.rotation.x=-.048*run*(1-s*sin(step))-.198*charge-.255*push
    hand.rotation.x=.069*run*sin(step-.39)+.279*charge-.05*push
    seal.scale.setScalar(max(.0001,smooth(.18,.99,charge+.87*push)))
    seal.rotation.y=s*.6*t
  })
}

function foot(r:Rig,s:number){
  r.at(r.body)
  const body=r.bind!(0,0)[0],start=r.positions.length
  const leg=r.joint('leg.'+s,[s*.126,.454,-.004],r.body.parent!)
  const thigh=r.bind!(0,0)[0]
  const foot=r.joint('boot.'+s,[s*.129,.123,.019],leg)
  const sole=r.bind!(0,0)[0]
  const light=new T.Color(amber),dark=new T.Color(peat),p=new T.Color()
  r.bind=y=>y>.287?[thigh,body,smooth(.316,.58,y)]:[thigh,sole,smooth(.197,.068,y)]
  r.lathe([
    [.016,.028,.042,.047,s*.129],[.048,.064,.093,.057,s*.129],
    [.097,.054,.072,.021,s*.129],[.145,.056,.063,.005,s*.131],
    [.283,.101,.128,0,s*.133],[.417,.133,.164,0,s*.132],
    [.599,.139,.185,-.002,s*.122],[.782,.122,.178,.001,s*.108],
    [.96,.061,.082,.007,s*.091],
  ],(_,y)=>p.copy(dark).lerp(light,smooth(.049,.224,y)),14)
  r.at(foot)
  for(let i=-1;i<=1;i++){
    r.oval([s*(.134+i*.054),.043,.118-abs(i)*.013],[.04,.045,.128-.014*abs(i)],peat,[.047,s*(.136+.131*i),0],10)
  }
  r.coat(start,'fur')
  r.motion(({run,step,air,charge,action})=>{
    const kick=s*sin(step),lift=max(0,-s*cos(step))
    leg.position.z=-.004+.088*run*kick-.087*air+.048*s*charge-.061*s*action
    leg.position.y=.454+.073*run*lift+.019*air
    leg.rotation.x=-.248*run*kick+.43*air
    foot.rotation.x=.213*run*kick+.052*run*lift-.164*air
  })
}

/** A thick low sweep ending in an upturned point. A separate chain
 * holds the tail just above the ground while the torso pitches forward. */
function tail(r:Rig){
  const path:Point[]=[
    [0,.532,-.102],[.021,.382,-.373],[.087,.316,-.705],
    [.218,.355,-1.135],[.361,.538,-1.451],[.418,.739,-1.52],
    [.436,.917,-1.488],[.411,1.056,-1.357],
  ]
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  const radii=[.199,.172,.15,.133,.112,.091,.055,.004]
  const start=r.positions.length
  r.at(r.body)
  const bone=[r.bind!(0,0)[0]]
  const joints:T.Bone[]=[]
  for(let i=0;i<5;i++){
    joints.push(r.joint('tail.'+i,curve.getPoint(i*.207).toArray(),joints[i-1]??r.body.parent!))
    bone.push(r.bind!(0,0)[0])
  }
  r.bind=(_,u)=>{
    const v=clamp(u/.207+.53,0,4.999),base=Math.floor(v)
    return [bone[base],bone[base+1],smooth(0,1,v-base)]
  }
  const right=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3(),slope=new T.Vector3()
  let radius=0
  r.rings(28,16,(v,u,a)=>{
    if(!u){
      curve.getPoint(v,point)
      curve.getTangent(v,slope)
      right.set(1,0,0).projectOnPlane(slope).normalize()
      up.crossVectors(right,slope)
      const n=v*7,i=Math.min(6,Math.floor(n))
      radius=mix(radii[i],radii[i+1],n-i)*(1-.12*smooth(.81,1,v))
    }
    const h=radius*cos(a),w=radius*sin(a)
    return [point.x+w*right.x+h*up.x,point.y+w*right.y+h*up.y,point.z+w*right.z+h*up.z]
  },amber)
  r.coat(start,'fur')
  const tip=r.joint('tail.tip',[.435,.942,-1.469],joints[4])
  let drive=0
  const angles=[0,0,0,0,0]
  let last=0
  r.motion(({t,step,run,air,charge,action,finishing})=>{
    drive=finishing?action:0
    const dt=last?t-last:0
    last=t
    for(let i=0;i<joints.length;i++){
      const wag=.017*sin(1.83*t-i*.58)+.044*run*sin(step-.57*i)
      angles[i]=mix(angles[i],i?angles[i-1]:-.48*r.body.rotation.y,decay(11,dt))
      const free=finishing?1-action:1
      joints[i].rotation.set((i===0?.146:.026)*air+.027*run+.019*action*free+.033*charge,
        (wag+.47*angles[i])*free,.012*sin(t*2.41-.48*i)*free,'YXZ')
    }
  })
  return tailClearance(joints,tip,()=>drive)
}

// Blend the roots of the limbs into the long torso. Independent loops at
// the arm and hip can then flex without leaving a hard lighting seam.
function roots(actor:Actor){
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const {position,normal,skinIndex}=mesh.geometry.attributes
  const q=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3()
  for(let i=0;i<position.count;i++){
    const name=mesh.skeleton.bones[skinIndex.getX(i)].name
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    if(name==='body'||name.startsWith('leg.')||name.startsWith('arm.')){
      const thighs=smooth(.325,.479,y)*smooth(.836,.62,y)
      const upper=smooth(2.001,2.204,y)*smooth(2.538,2.33,y)
      const weight=max(thighs,upper)
      if(weight===0)continue
      q.set(x,thighs?-.179*smooth(.697,.293,y):.025,z+.005).normalize()
      p.fromBufferAttribute(normal,i).lerp(q,weight).normalize()
      normal.setXYZ(i,p.x,p.y,p.z)
    }else if(name==='tail.0'){
      const w=smooth(-.439,-.201,z)
      n.set(x,-.083,z).normalize()
      p.fromBufferAttribute(normal,i).lerp(n,w).normalize()
      normal.setXYZ(i,p.x,p.y,p.z)
    }
  }
  return actor
}

// 奶皮子, modeled from the supplied portrait. “veil” is the stable save ID.
export function veilArt():Actor {
  const r=new Rig('veil',hip,neck)
  spine(r)
  for(const s of sides){
    face(r,s)
    foot(r,s)
    arm(r,s)
  }
  lip(r)
  const conform=tail(r)
  const actor=roots(r.finish(.71))
  actor.conform=conform
  return actor
}
