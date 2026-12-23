import { Color, Vector3 } from 'three'
import { clamp, decay, smooth, TAU } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { sin, cos, PI, abs, max }=Math

/** A curved vane with a raised midrib and a light catching edge. Sweep the
 * section perpendicular to the spine, including through a hooked tip. */
function plume(r:Rig, from:Point, bend:Point, to:Point, normal:Point,
  width:number, depth:number, base:number, tip:number, rows=8) {
  const a=new Vector3(...from), b=new Vector3(...bend), c=new Vector3(...to)
  const start=b.clone().sub(a), end=c.clone().sub(b), tangent=new Vector3()
  const axis=new Vector3(...normal), across=new Vector3(), out=new Vector3(), p=new Vector3()
  const root=new Color(base), edge=new Color(tip), paint=new Color()
  r.rings(rows,8,(row,u,angle)=>{
    const v=.5-.5*cos(PI*row)
    if(u===0) {
      const t=1-v
      p.copy(a).multiplyScalar(t*t).addScaledVector(b,2*t*v).addScaledVector(c,v*v)
      tangent.lerpVectors(start,end,v)
      across.crossVectors(tangent,axis).normalize()
      out.crossVectors(across,tangent).normalize()
    }
    const size=max(.001,sin(PI*row))
    const w=width*size*sin(angle), d=depth*size*cos(angle)
    return [p.x+w*across.x+d*out.x,p.y+w*across.y+d*out.y,p.z+w*across.z+d*out.z]
  },(_x,_y,_z,row,u)=>paint.copy(root).lerp(edge,
    clamp(.17*row+.09*cos(2*TAU*u)+smooth(.55,.78,row+.04*sin(TAU*u)))))
}

/** The pupil moves within a fixed eyelid. A warm lower crescent shows when
 * the bird looks up, a sea-glass rim when the diver turns into a stroke. */
function eye(r:Rig,s:number,bird:boolean) {
  const x=s*(bird?.178:.149), y=bird?1.71:1.294, z=bird?.489:.654
  const start=r.positions.length
  const lid=r.joint('blink.'+s,[x,y,z])
  const socket=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const pupil=r.bind!(0,0)[0]
  const lens=[
    [0,.041],[.51,.037],[.6,.033],[.64,.031],[.79,.024],
    [.83,.021],[.91,.016],[1,.008],[1.04,-.004],[1.09,-.04],
  ]
  const iris=wash(bird?0xe18b31:0x57f3d2,bird?0x603022:0x0b425f,y-.071,.097)
  const rim=bird?0x592331:0x103657
  const width=bird?.094:.087
  r.bind=(_,v)=>[pupil,socket,smooth(.34,.75,v)]
  r.rings(lens.length-1,16,(v,_,a)=>{
    const [radius,relief]=lens[Math.round(v*(lens.length-1))]
    const u=radius*sin(a)
    return [x+width*u,y+.099*(radius*cos(a)-.11*u*u),z+relief]
  },(px,py,_,v)=>{
    const i=Math.round(v*(lens.length-1))
    if(i<=2)return ink
    if(i<=4)return iris(px,py)
    return i<7&&py<y+.046?(bird?ivory:0xe2fff3):rim
  })
  r.at(gaze)
  r.oval([x-.021,y+.031,z+.038],[.018,.02,.008],0xfffdf1,undefined,8)
  r.oval([x+.024,y-.019,z+.039],[.008,.008,.004],ivory,undefined,6)
  r.coat(start,'glass')
  r.motion(({t,action,charge,talk,glide})=>{
    const phase=t%(bird?5.18:4.41)
    const blink=1-smooth(.027,.145,abs(phase-(bird?2.81:2.39)))
    const squint=.22*max(action,charge)+.1*talk
    const look=sin(1.67*t+.56*sin(3*t))
    lid.rotation.set(bird?-.18:-.215,s*(bird?.47:.49),s*(.04+.16*action),'YXZ')
    lid.scale.set(1,(1-.94*blink)*(1-squint+(bird?.072:.038)*sin(2.2*t+s*.58)),1-.66*blink)
    gaze.position.set(-.006*s+.01*look,.006*cos(2*t)+.008*talk-.009*glide,-.012*blink)
  })
}

// Blend the stance once per frame before the individual joints read it.
// A glide can start in mid-flap or end before the feet land.
function easeGlide(r:Rig) {
  let last=0, blend=0
  r.motion(m=>{
    blend+=(m.glide-blend)*decay(15,m.t-last)
    last=m.t
    m.glide=blend
  })
}

// First let the shared feet plant their soles. In flight draw both ankles
// behind the body, with a light alternating kick on the swimmer.
function trailFeet(r:Rig,bird:boolean) {
  for(const s of sides) {
    const leg=r.body.parent!.getObjectByName('leg.'+s)!
    const knee=leg.getObjectByName('knee.'+s)!
    const foot=knee.getObjectByName('boot.'+s)!
    r.motion(({t,glide,air,climb})=>{
      const tuck=climb===undefined?max(glide,air*(bird?.41:.68)):0
      const kick=bird?0:.17*s*sin(t*4.12-.95)
      leg.rotation.x+=(.73+kick-leg.rotation.x)*tuck
      knee.rotation.x+=((bird?.94:.63)-knee.rotation.x)*tuck
      foot.rotation.x+=(1.39-foot.rotation.x)*tuck
      foot.rotation.y=s*((bird?.12:.087)-.29*tuck)
    })
  }
}

const sea=0x108880, night=0x1b3053, jade=0x4bd7b4

function breast(r:Rig) {
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  r.bind=y=>[body,head,smooth(1.126,1.48,y)]
  // Drape entire loops down the front of the pear. Both detail levels
  // follow the copper hem, even where it turns under the belly.
  // height, width, depth, offset, drop at the breast
  const loops=[
    [.158,.009,.01,-.05,0],[.183,.218,.24,-.05,0],[.239,.356,.4,-.047,.01],
    [.335,.47,.515,-.045,.035],[.465,.55,.584,-.04,.079],[.61,.595,.626,-.032,.145],
    [.759,.604,.644,-.024,.193],[.848,.59,.636,-.018,.21],[.919,.57,.617,-.009,.213],
    [.987,.54,.591,0,.195],[1.065,.504,.557,.011,.145],[1.14,.469,.51,.025,.079],
    [1.226,.424,.456,.047,.03],[1.319,.389,.402,.081,0],[1.417,.369,.377,.112,0],
    [1.523,.368,.386,.125,0],[1.631,.375,.393,.128,0],[1.73,.37,.387,.123,0],
    [1.829,.339,.356,.116,0],[1.912,.289,.301,.108,0],[1.977,.221,.232,.103,0],
    [2.021,.135,.144,.1,0],[2.04,.066,.072,.1,0],[2.046,.002,.002,.1,0],
  ]
  const back=wash(night,sea,.25,.7), chest=wash(0xc9491d,0xffc446,.555,.67)
  const cream=new Color(0xffe6a4)
  r.rings(loops.length-1,28,(v,_,a)=>{
    const [y,w,d,z,drop]=loops[Math.round(v*(loops.length-1))]
    const front=(1+cos(a))*.5
    return [w*sin(a),y-drop*front**4,z+d*cos(a)]
  },(x,y,_,v)=>back(x,y).lerp(chest(x,y),smooth(5.6,8.5,v*(loops.length-1)))
    .lerp(cream,smooth(1.235,1.744,y)))
  for(const s of sides) {
    r.at(r.body)
    r.oval([s*.21,.327,-.041],[.173,.162,.18],wash(night,sea,.2,.42))
  }
  const hackles=r.joint('hackles',[0,1.278,.38],r.body)
  for(let j=-1;j<=1;j++) {
    const k=abs(j)
    plume(r,[.095*j,1.339,.359],[.26*j,1.047,.619-.063*k],
      [.261*j,.759+.128*k,.637-.091*k],[j*.51,0,1],
      .138,.039,0xffcb48,k?0xe3741d:0xf58b22)
  }
  r.motion(({t,step,run,air,glide,talk})=>{
    // Hold the head still over each foot, then jab it forward in one beat.
    const jab=run*(smooth(-.35,.4,-cos(step*2-.35))-.5)
    const breath=sin(2.68*t-.47)
    r.body.position.z=.037*jab
    r.body.rotation.x+=.054*jab+.115*glide
    r.head.position.z=.117*jab+.008*breath+.043*talk
    r.head.rotation.x-=.112*jab+.2*glide+.061*talk
    hackles.rotation.x=-.027*breath-.052*run*sin(2*step-1.17)-.043*air-.041*talk
    hackles.rotation.z=.051*run*sin(step)
  })
}

function wings(r:Rig,s:number) {
  const wing=r.joint('wing.'+s,[s*.365,1.133,0],r.body)
  r.oval([s*.511,.959,-.025],[.202,.324,.349],wash(0x116572,jade,.71,.54),[.32,0,s*.38],16)
  // The leading edge stays at the weapon grip. Spread the long primaries
  // behind it and roll their tips back up on recovery.
  const wrist=r.joint('primaries.'+s,[s*.556,.942,0],wing)
  for(let i=0;i<5;i++) {
    plume(r,[s*.529,1.067,.173-i*.078],[s*(.721-.019*i),.645,.237-i*.135],
      [s*(.653-.024*i),.218+i*.063,.205-i*.195],[1,0,0],.125,.064,
      i%2?0x215580:night,i===0?gold:0x2599a2)
  }
  r.at(wing)
  for(let i=0;i<3;i++) {
    plume(r,[s*.554,1.168,.15-i*.143],[s*.788,.93,.203-i*.214],
      [s*.659,.576+i*.042,.181-i*.237],[1,0,0],.13,.067,sea,i===1?gold:jade)
  }
  r.motion(({t,step,air,run,action,glide,talk,charge,punch})=>{
    const lift=air*(1-glide), beat=t*11, soar=t*3.6+s*.28
    const reach=action*(s*punch<0?.31:1)
    const spread=max(glide,.71*air,reach)
    wing.rotation.set(.3*run*s*cos(step)-1.22*reach+.14*lift*sin(beat)-.13*glide,
      s*(.12*glide+.077*run),s*(.03*sin(t*3)+.19*run+.23*talk+.46*charge+
      max(glide*(1.315+.12*sin(soar)),lift*(.93+.53*sin(beat)),.85*reach)))
    wrist.rotation.set(-.16*run*s*cos(step)+.16*glide,.14*s*glide,
      s*(.23*spread+.34*lift*sin(beat-.98)+.149*glide*sin(soar-1.08)))
    wrist.scale.set(1,.715+.617*spread,.74+.48*spread)
  })
}

function train(r:Rig) {
  const fan=r.joint('train',[.107,.847,-.402],r.body)
  // Spread the hooks as they turn downwards. Overlap their roots with
  // two shorter coverts that grow out of the dark band on the back.
  for(let i=0;i<4;i++) {
    plume(r,[.153,.646,-.34],[1.121+.032*i,2.633-.367*i,-.719-.057*i],
      [.922+.065*i,1.582-.223*i,-1.449+.064*i],[1,-.2,.24],
      .148-.006*i,.093,i%2?sea:night,i%2?jade:gold,14)
  }
  for(let i=0;i<2;i++) {
    plume(r,[.052,.53,-.394],[.38+.084*i,.883,-.789],
      [.584+.167*i,1.385-.286*i,-.838],[.46,.05,-1],.147,.087,0x115165,i?sea:jade)
  }
  r.motion(({t,run,step,air,glide})=>{
    fan.rotation.set(.044*cos(t*2.68-.96)+.114*run*sin(step*2-1.31)-.27*air-.195*glide,
      .047*sin(t*2)+.118*run*cos(step-.78)+.227*glide,-.033*cos(t*2))
    fan.scale.x=1+.14*glide
  })
}

type Strut={aside:number,poise:number,lift:number,plant:number}

function stare(r:Rig,s:number,cue:Strut) {
  const x=s*.212,y=1.645,z=.452
  const lid=r.joint('blink.'+s,[x,y,z])
  const start=r.positions.length
  // Flat sea-glass discs with deliberately small matte pupils.
  const rings=[[0,.026],[.58,.022],[.71,.018],[.79,.016],[.86,.012],[1,.006],[1.04,-.04]]
  r.rings(rings.length-1,16,(v,_,a)=>{
    const [radius,h]=rings[Math.round(v*(rings.length-1))]
    return [x+.075*radius*sin(a),y+.073*radius*cos(a),z+h]
  },(_x,_y,_z,v)=>v<.4?0xfffbe1:v<.75?jade:0x12373a)
  r.coat(start,'enamel')
  const dark=r.positions.length
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  r.oval([x,y,z+.025],[.029,.031,.009],ink,undefined,12)
  const brow=r.joint('brow.'+s,[x,y+.062,z],lid)
  plume(r,[x-.055,y+.046,z+.008],[x,y+.093,z+.01],[x+.055,y+.046,z+.008],
    [0,0,1],.009,.008,ink,ink,6)
  r.coat(dark,'ink')
  r.motion(({t,talk,action,glide,charge,glance})=>{
    const blink=1-smooth(.035,.144,abs(t%5.18-2.81))
    const focus=max(action,charge)
    lid.rotation.set(-.035,s*.596,0,'YXZ')
    lid.scale.y=(1-.94*blink)*(1-.15*focus+.085*talk)
    gaze.position.set(.005*s-.019*cue.aside+.013*glance,.005*talk-.012*glide,0)
    brow.position.y=.062-.023*focus
    brow.rotation.z=s*.39*focus
  })
}

function roosterFace(r:Rig,cue:Strut) {
  for(const s of sides)stare(r,s,cue)
  const soft=r.positions.length
  const cap=r.joint('comb',[0,1.972,.143])
  const scarlet=wash(0xad0e29,0xff412d,1.948,.386)
  // Tilt the three lobes in different planes. The narrow side of the
  // comb is still a scalloped silhouette when seen straight on.
  r.oval([0,2.017,.086],[.159,.138,.313],scarlet,undefined,12)
  for(let i=-1;i<=1;i++) {
    const x=.156*i, z=.092+.176*i, h=2.513-.125*i*i+.013*i
    r.lathe([[1.946,.005,.009,z,.21*x],[2.042,.113,.147,z,.46*x],
      [2.165,.129,.161,z-.023,.78*x],[h-.116,.115,.148,z-.084,x-.023],
      [h-.041,.09,.12,z-.156,x-.065],[h,.003,.005,z-.183,x-.091]],scarlet,12)
  }
  r.coat(soft,'shell')

  // A single curved seam in the face. Stretch the inside of the mouth
  // down from its top edge when the lower bill drops to talk.
  const bill=r.positions.length
  const beak=r.joint('beak',[0,1.578,.469])
  const wattle=r.joint('wattle',[0,1.583,.513],beak)
  r.rings(10,8,(v,_,a)=>{
    const u=2*v-1, radius=max(.001,1-u*u)**.4
    return [.114*u,1.578+.012*u*u+.012*radius*cos(a),.524-.02*u*u+.017*radius*sin(a)]
  },ink)
  r.coat(bill,'ink')
  r.motion(({step,run,t,air,talk,action})=>{
    cap.rotation.x=.053*sin(t*2.68-.56)+run*.21*sin(step*2-.88)-.21*air+.17*cue.plant
    cap.rotation.z=.116*run*sin(step)+.124*talk+.124*cue.poise
    beak.rotation.x=.62*talk+.245*action
    wattle.scale.y=1+2.42*talk+1.2*action
  })
}

/** A long inspection, one suspended foot, then a very short step. */
function ceremony(r:Rig) {
  const leg=r.body.parent!.getObjectByName('leg.1')!
  const knee=leg.getObjectByName('knee.1')!
  const foot=knee.getObjectByName('boot.1')!
  const cue:Strut={aside:0,poise:0,lift:0,plant:0}
  let start=0,last=0
  r.motion(({t,run,air,action,talk,charge,glide,climb})=>{
    // Ease out of an interrupted step. Start the inspection from scratch
    // once both feet are back on the ground.
    if(climb!==undefined||max(run,air,action,talk,charge,glide)>.04)start=t
    const phase=(t-start)%5.18
    if(t-start<.5){
      const release=1-decay(24,t-last)
      cue.aside*=release
      cue.poise*=release
      cue.lift*=release
      cue.plant*=release
    }else{
      cue.aside=smooth(.71,.806,phase)-smooth(1.81,1.895,phase)
      cue.poise=smooth(.84,1.08,phase)-smooth(1.71,1.98,phase)
      cue.lift=smooth(1.12,1.28,phase)-smooth(1.625,1.737,phase)
      cue.plant=smooth(1.69,1.77,phase)-smooth(1.77,1.93,phase)
    }
    last=t
    const {poise,lift,plant}=cue
    r.body.position.x=-.093*poise
    r.body.position.y-=.042*plant
    r.head.rotation.x+=.121*plant
    r.body.rotation.z+=.082*poise
    r.head.rotation.z-=.176*poise
    leg.position.y+=.112*lift
    leg.rotation.x-=.68*lift
    knee.rotation.x+=.47*lift
    foot.rotation.x-=.17*lift
  })
  return cue
}

/** Copper hackles, sea-green shoulders and a fan of sickle feathers. */
export function roosterArt():Actor {
  const r=new Rig('rooster',.545,1.209)
  r.feet(.21,.45,0xdf762a,gold,.124,0,'fin')
  easeGlide(r)
  const cue=ceremony(r)
  trailFeet(r,true)
  r.coat(0,'shell')
  const down=r.positions.length
  breast(r)
  for(const s of sides) wings(r,s)
  train(r)
  r.coat(down,'feather')
  roosterFace(r,cue)
  return r.finish(.54)
}

const copper=0xb65229, scale=0x149fa3, fin=0xff692c, teal=0x123954, foam=0xc5fff0

/** Cross sections run from the tail stem to the nose. The taper and the
 * saddle markings travel together as the back bends behind the shoulders. */
function koi(r:Rig) {
  const body=r.bind!(0,0)[0]
  const tail=r.joint('fluke',[0,1.024,-.587])
  const stem=r.bind!(0,0)[0]
  const fork=r.joint('fork',[.174,.929,-1.029],tail)
  const tip=r.bind!(0,0)[0]
  // z, lateral radius, vertical radius, centre height, lateral offset
  const sections=[
    [-1.143,.006,.007,.924,.197],[-1.102,.091,.086,.923,.193],
    [-1.031,.117,.109,.929,.174],[-.937,.125,.126,.938,.135],
    [-.822,.174,.193,.952,.082],[-.716,.25,.289,.983,.04],
    [-.596,.334,.419,1.017,.016],[-.462,.417,.525,1.043,0],
    [-.298,.481,.633,1.042,0],[-.117,.526,.699,1.03,0],
    [.058,.535,.713,1.02,0],[.21,.508,.689,1.027,0],
    [.343,.459,.607,1.063,0],[.459,.399,.512,1.101,0],
    [.531,.337,.432,1.139,0],[.593,.274,.348,1.168,0],
    [.641,.195,.252,1.201,0],[.679,.11,.14,1.221,0],[.696,.001,.001,1.228,0],
  ]
  const section=(v:number)=>sections[Math.round(v*(sections.length-1))]
  r.bind=(_,v)=>{
    const z=section(v)[0]
    return z<-.841?[stem,tip,smooth(-.841,-1.135,z)]:[body,stem,smooth(-.351,-.841,z)]
  }
  const back=wash(scale,0x166280,1.14,.61), belly=new Color(0xffedc3), pearl=new Color(foam)
  r.rings(sections.length-1,32,(v,_,a)=>{
    const [z,w,h,y,x]=section(v)
    return [x+w*sin(a),y-h*cos(a),z]
  },(x,y,z)=>{
    const cream=smooth(.076,-.083,y-.875-.22*z+.54*abs(x))
    const bib=smooth(-.77,-.11,z)
    const bridge=smooth(.381,.65,z)
    return back(x,y).lerp(pearl,.31*bridge+.29*smooth(.16,.009,abs(y-.961+.2*z)))
      .lerp(belly,cream*bib)
  })
  return {tail,fork}
}

/** The paddle is a single blade. Its ribbing fans out from the socket,
 * curving into the scalloped trailing edge instead of splitting into digits. */
function paddle(r:Rig,s:number) {
  const arm=r.joint('paddle.'+s,[s*.41,.934,.115])
  const base=r.bind!(0,0)[0]
  const fringe=r.joint('rays.'+s,[s*.735,.646,.158],arm)
  const ends=r.bind!(0,0)[0]
  r.bind=(_,v)=>[base,ends,smooth(.52,.965,v)]
  const edge=new Color(0xffdf84), pigment=new Color(fin), paint=new Color()
  r.rings(10,24,(v,_,a)=>{
    const u=.5-.5*cos(PI*v), k=s*sin(a)
    const ray=cos(4*PI*k)
    const w=max(.001,sin(PI*v))
    const reach=u-(.076*k+.017*ray)*w*w
    const depth=(.066+.009*ray)*w*cos(a)
    return [s*(.402+.518*reach+.61*depth),.966-.743*reach+.337*reach*reach+.79*depth,
      .145+.059*u+k*w*(.138+.111*u)]
  },(_x,_y,_z,v,u)=>paint.copy(pigment).lerp(edge,
    clamp(.09+.077*cos(4*PI*sin(TAU*u))+.79*smooth(.48,.94,v))))
  r.motion(({t,step,air,run,action,talk,charge,glide,punch})=>{
    const swim=max(glide,.56*air), beat=4.12*t
    const stroke=sin(beat+.85*s), reach=action*(s*punch<0?.32:1)
    arm.rotation.set(.16*stroke+run*.66*s*cos(step)-1.21*reach+swim*.53*cos(beat+.85*s),
      s*(.29*swim*cos(beat)+.17*charge),
      s*(.11*s+.085*stroke+.19*run+swim*(.531+.435*stroke)+.49*talk))
    fringe.rotation.z=s*(.119+.159*swim)*sin(beat+.85*s-1.18)
    fringe.rotation.x=.141*swim*cos(beat+s-.99)
  })
}

function markings(r:Rig,s:number) {
  r.at(r.body)
  // Crescent gills just above the moving shoulder.
  for(let i=0;i<2;i++){
    plume(r,[s*(.449-.038*i),1.393,-.033-.147*i],
      [s*(.557-.019*i),1.192,-.128-.147*i],
      [s*(.521-.017*i),1.027,-.081-.147*i],[s,.26,-.17],.03,.021,teal,scale)
  }
  r.oval([s*.295,1.323,-.49],[.138,.106,.031],foam,[.464,-s*.63,.29*s],12)
  r.oval([s*.233,1.508,-.376],[.061,.058,.024],gold,[.83,-s*.49,0],10)
  r.oval([s*.237,1.173,.61],[.052,.025,.012],0xff9b71,[0,s*.61,0],10)
}

/** A small coral pout. The corners stay put while the centre of the lip
 * parts, with a second surface behind it for the tongue and oral cavity. */
function smile(r:Rig) {
  const lips=r.joint('lips',[0,1.121,.674])
  const lip=r.bind!(0,0)[0]
  const mouth=r.joint('mouth',[0,1.121,.674],lips)
  const jaw=r.bind!(0,0)[0]
  const start=r.positions.length
  let weight=0
  r.bind=()=>[lip,jaw,weight]
  r.rings(8,24,(v,_,a)=>{
    const u=sin(a), h=cos(a)
    weight=.5*(1-h)*(1-u*u)
    const radius=.016+.006*h*h
    return [u*(.114+radius*sin(TAU*v)),1.121+.025*u*u+h*(.027+radius*sin(TAU*v)),
      .695-.019*u*u+radius*cos(TAU*v)]
  },wash(0xf64b2f,0xff9542,1.087,.072))
  r.coat(start,'enamel')
  const inside=r.positions.length
  r.rings(5,20,(v,_,a)=>{
    const u=v*sin(a), h=v*cos(a)
    weight=.5*(1-h)*(1-u*u)
    return [.115*u,1.121+.025*u*u+.028*h,.700-.019*u*u-.007*v*v]
  },(_x,_y,_z,v,u)=>v*cos(u*TAU)<-.21?0xeb5e58:0x401c32)
  r.coat(inside,'ink')
  r.motion(({t,talk,action,glide})=>{
    const inhale=.5+.5*sin(4.12*t-.79)
    const open=.077*talk+.034*action+(.008+.024*glide)*inhale
    mouth.position.y=-open
    lips.scale.x=1-1.87*open
    lips.position.z=.674+.153*open
  })
}

function divingKit(r:Rig) {
  r.at(r.body)
  const rim=r.positions.length
  // Shape the bezel around the actual cheeks. The opening is empty,
  // leaving the whole living face in place in a clean study.
  r.rings(8,32,(v,_,a)=>{
    const up=cos(a), wire=sin(TAU*v)
    return [(.327+.027*wire)*sin(a),1.234+(.292+.027*wire)*up,
      .537+.053*up*up-.029*up+.035*cos(TAU*v)-.02*wire]
  },(_x,_y,_z,v)=>v<.16||v>.84?gold:copper)
  for(const s of sides) {
    r.oval([s*.475,1.187,.252],[.067,.113,.123],copper,[0,s*.271,0])
    r.oval([s*.52,1.19,.272],[.027,.076,.081],gold,[0,-s*.29,0],10)
    r.oval([s*.539,1.19,.279],[.018,.044,.048],teal,[0,-s*.29,0],8)
  }
  r.coat(rim,'brass')
  r.prop(rim)
  const lamp=r.positions.length
  r.pillar([0,1.702,.223],.078,.058,.177,copper)
  r.beam([0,1.784,.203],[0,1.784,.365],.081,copper,.105,12)
  r.ring([0,1.784,.362],.092,.014,gold,[0,0,0],16)
  r.coat(lamp,'brass')
  const lens=r.positions.length
  r.oval([0,1.784,.367],[.085,.085,.047],0xf1ffb9)
  r.oval([-.021,1.81,.407],[.024,.022,.009],0xffffee,undefined,8)
  r.coat(lens,'glass')
  r.prop(lamp)
}

/** A walking koi diver with a brass lamp and a split, flexing tail. */
export function fishArt():Actor {
  const r=new Rig('fish',.54)
  r.feet(.212,.537,teal,0xde6629,.158,0,'fin')
  easeGlide(r)
  trailFeet(r,false)
  r.coat(0,'leather')
  const skin=r.positions.length
  const {tail,fork}=koi(r)
  for(const s of sides) markings(r,s)
  r.coat(skin,'shell')
  const fins=r.positions.length
  r.at(r.body)
  plume(r,[0,1.637,.117],[0,2.081,-.25],[0,1.418,-.627],[1,0,0],.119,.046,fin,gold,12)
  for(const s of sides) {
    paddle(r,s)
    r.at(fork)
    plume(r,[.153,.927,-.992],[.22+s*.351,.936+s*.255,-1.163],
      [.249+s*.592,.975+s*.406,-1.491+.05*s],[.64,-1,0],.146,.065,fin,0xffdc6b,10)
  }
  r.coat(fins,'feather')
  for(const s of sides) eye(r,s,false)
  smile(r)
  divingKit(r)
  r.motion(({t,step,run,air,action,talk,glide,climb})=>{
    // Diving maps to glide on the lead. Airborne companions still scull
    // gently. Let the bank travel down the spine before the fork whips over.
    const swim=climb===undefined?max(glide,.56*air):0
    const beat=4.12*t
    r.body.rotation.z+=(.035+.241*swim)*sin(beat)
    r.body.rotation.y+=.146*swim*sin(beat)
    r.body.rotation.x+=swim*(.244+.074*cos(beat))
    r.body.position.y+=.062*swim*sin(beat-.48)+.024*run*cos(2*step)
    tail.rotation.set(.073*sin(beat-.51)-.136*swim,
      (.193+.346*swim)*sin(beat-.88)+.29*run*sin(step-.71)+.37*action,
      .166*swim*sin(beat-.88))
    fork.rotation.set(.112*swim*cos(beat-1.71),
      (.249+.316*swim)*sin(beat-1.81)+.23*run*sin(step-1.54),
      .134*sin(beat-1.81)+.226*talk+.19*swim*sin(beat-1.81))
  })
  return r.finish(.39)
}
