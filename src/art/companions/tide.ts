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

const copper=0xa04d2d, scale=0x139b9c, fin=0xf4622d, teal=0x123954

/** A high, narrow chest drops straight down over the shanks. The back
 * scoops in underneath the dorsal and sweeps off to one side. */
function koi(r:Rig) {
  r.at(r.body)
  const body=r.bind!(0,0)[0]
  const tail=r.joint('fluke',[0,1.076,-.55])
  const stem=r.bind!(0,0)[0]
  const fork=r.joint('fork',[.214,1.015,-1.06],tail)
  const tip=r.bind!(0,0)[0]
  // z, lateral radius, vertical radius, centre height, lateral offset
  const sections=[
    [-1.149,.003,.004,1.021,.251],[-1.109,.077,.081,1.017,.236],
    [-1.06,.098,.101,1.015,.214],[-.941,.109,.113,1.009,.151],
    [-.814,.152,.162,1.019,.086],[-.696,.211,.24,1.042,.038],
    [-.581,.287,.357,1.07,.012],[-.461,.362,.47,1.092,0],
    [-.3,.427,.581,1.104,0],[-.121,.474,.66,1.096,0],
    [.046,.493,.687,1.087,0],[.199,.482,.668,1.09,0],
    [.337,.445,.601,1.111,0],[.453,.39,.517,1.132,0],
    [.537,.329,.426,1.154,0],[.601,.263,.334,1.176,0],
    [.651,.184,.234,1.193,0],[.681,.103,.131,1.206,0],[.695,.001,.001,1.211,0],
  ]
  const section=(v:number)=>sections[Math.round(v*(sections.length-1))]
  r.bind=(_,v)=>{
    const z=section(v)[0]
    return z<-.814?[stem,tip,smooth(-.814,-1.109,z)]:[body,stem,smooth(-.3,-.814,z)]
  }
  const back=wash(scale,0x155677,1.18,.59), belly=new Color(0xffefc4), pearl=new Color(0xc5fff0)
  r.rings(sections.length-1,40,(v,_,a)=>{
    const [z,w,h,y,x]=section(v)
    return [x+w*sin(a),y-h*cos(a),z]
  },(x,y,z)=>{
    const cream=smooth(.081,-.052,y-.946-.172*z+.41*abs(x))*smooth(-.74,-.15,z)
    const stripe=smooth(.153,.013,abs(y-1.023+.23*z))*smooth(.62,.03,z)
    return back(x,y).lerp(pearl,.21*smooth(.36,.65,z)+.39*stripe).lerp(belly,cream)
  })
  // Trace the gill slits on the curved flank between adjacent sections.
  r.at(r.body)
  for(const s of sides)for(const i of [9,10]){
    const [z,w,h,y]=sections[i], [next,width,height,center]=sections[i+1]
    r.rings(9,8,(v,_,a)=>{
      const k=.19+.55*(2*v-1)**2, rise=1.078+.327*v
      const u=(rise-y-k*(center-y))/(h+k*(height-h))
      const x=(w+k*(width-w))*Math.sqrt(1-u*u)
      return [s*(x+.014*sin(a)*sin(PI*v)),rise,z+k*(next-z)+s*.027*cos(a)*sin(PI*v)]
    },teal)
  }
  return {tail,fork}
}

/** A caudal fan cut into two scythes. The notch stays on the stem while
 * the outer halves fold astern, briefly showing just one thin edge. */
function caudal(r:Rig,fork:Rig['body'],s:number) {
  r.at(fork)
  const base=r.bind!(0,0)[0]
  const lobe=r.joint('lobe.'+s,[.214,1.015,-1.06],fork)
  const end=r.bind!(0,0)[0]
  r.bind=(_,v)=>[base,end,smooth(.14,.89,v)]
  const red=new Color(0xce4228), amber=new Color(0xffde6c), paint=new Color()
  r.rings(14,16,(v,_,a)=>{
    const u=.5-.5*cos(PI*v), spread=s*u*(.769+.021*s), arc=sin(PI*v)
    const width=.099*(1-u)+.157*arc
    const depth=s*(.079*(1-u)+.064*arc)*sin(a)
    return [.214+.787*spread-.617*depth,1.015+.617*spread+.787*depth+.103*u*u-.078*sin(PI*u),
      -1.063-.118*u-.453*u*u-width*cos(a)]
  },(_x,_y,_z,v,u)=>paint.copy(red).lerp(amber,clamp(.09+.51*v+.4*smooth(.5,1,-cos(TAU*u)))))
  const axis=new Vector3(-.617,.787,0).normalize()
  r.motion(({t,step,run,glide,action,charge})=>{
    const beat=4.12*t-2.24
    const fold=.078*sin(beat)+.157*run*sin(step-1.94)+.54*glide*cos(beat)**2+.32*charge-.21*action
    lobe.quaternion.setFromAxisAngle(axis,s*fold)
  })
}

/** A long, drooping paddle with a blunt end. Keep the grip in the
 * thick part of the blade and let only the trailing web ripple. */
function paddle(r:Rig,s:number) {
  const arm=r.joint('paddle.'+s,[s*.41,.934,.115])
  const base=r.bind!(0,0)[0]
  const fringe=r.joint('rays.'+s,[s*.735,.646,.158],arm)
  const ends=r.bind!(0,0)[0]
  r.bind=(_,v)=>[base,ends,smooth(.55,.965,v)]
  const edge=new Color(0xffdc76), pigment=new Color(fin), paint=new Color()
  r.rings(12,24,(v,_,a)=>{
    const u=.5-.5*cos(PI*v), k=s*sin(a), w=sin(PI*v)
    const ray=cos(3*PI*k)
    const reach=u-(.073*k+.014*ray)*w*w
    const depth=(.067+.007*ray)*w*cos(a)
    return [s*(.377+.757*reach-.274*reach*reach+.74*depth),.988-.611*reach+.042*reach*reach+.65*depth,
      .117+.116*u+k*w*(.114+.142*u)]
  },(_x,_y,_z,v,u)=>paint.copy(pigment).lerp(edge,
    clamp(.084+.065*cos(3*PI*sin(TAU*u))+.79*smooth(.46,.94,v))))
  r.motion(({t,step,air,run,action,talk,charge,glide,punch})=>{
    const swim=max(glide,.56*air), beat=4.12*t
    const stroke=sin(beat+.85*s), reach=action*(s*punch<0?.32:1)
    arm.rotation.set(.12*stroke+run*.91*s*cos(step)-1.32*reach+swim*.61*cos(beat+.85*s),
      s*(.31*swim*cos(beat)+.17*charge),
      s*(.15*s-.113+.073*stroke+.137*run+swim*(.703+.54*stroke)+.63*talk+.24*reach))
    fringe.rotation.z=s*(.084+.242*swim)*sin(beat+.85*s-1.18)
    fringe.rotation.x=.143*swim*cos(beat+s-.99)+.19*run*s*cos(step-1.06)
  })
}

/** A single web runs from heel to curled toe. The body scarcely bobs,
 * even as a straight leg swings past the other like a parade march. */
function flipper(r:Rig,s:number){
  const x=s*.19, hip=.607, h=.123, shin=r.positions.length
  const leg=r.joint('leg.'+s,[x,hip,0],r.body.parent!)
  const upper=r.bind!(0,0)[0]
  const knee=r.joint('knee.'+s,[x,.34,0],leg)
  const lower=r.bind!(0,0)[0]
  const boot=r.joint('boot.'+s,[x,h,0],knee)
  const sole=r.bind!(0,0)[0]
  r.bind=y=>y<.34?[sole,lower,smooth(h,.34,y)]:[lower,upper,smooth(.34,hip,y)]
  r.lathe([[.096,.068,.062,0,x],[.211,.057,.058,0,x],[.34,.066,.069,0,x],
    [.531,.082,.088,0,x],[.64,.073,.064,0,x]],wash(teal,0x137a7d,.2,.33),12)
  r.coat(shin,'shell')
  r.at(boot)
  const web=r.positions.length
  // z, half width, top, sole height
  const profile=[[-.114,0,.07,.07],[-.079,.069,.14,.014],[0,.095,.176,0],
    [.072,.101,.142,0],[.177,.122,.087,0],[.301,.163,.064,0],
    [.411,.186,.071,.012],[.465,.184,.082,.031],[.49,.157,.07,.07]]
  const orange=new Color(0xe25122), amber=new Color(0xffbb41), paint=new Color()
  r.rings(profile.length-1,24,(v,_,a)=>{
    const [z,w,top,bottom]=profile[Math.round(v*(profile.length-1))]
    const k=sin(a), rib=cos(2*PI*k), lip=smooth(.68,1,v)
    return [x+w*k+s*.164*z,bottom+(top-bottom)*(.5-.5*cos(a))+.012*lip*rib,
      z+.023*lip*rib-.021*lip*k*k]
  },(_x,_y,_z,v,u)=>paint.copy(orange).lerp(amber,
    clamp(.8*smooth(.46,1,v)+.13*cos(TAU*sin(TAU*u)))))
  r.coat(web,'enamel')
  r.motion(({run,step,charge,air,glide,climb,t})=>{
    const lift=max(0,-s*sin(step))*run, reach=s*cos(step)*run
    const tuck=climb===undefined?max(glide,.68*air):0
    const pitch=2.63*tuck-.49*lift*reach
    // The long toe passes directly below the ankle midway through the
    // kick. Lift the heel by the vertical projection of the web.
    const clearance=.534*sin(pitch)+h*max(0,cos(pitch))-h
    const up=max(clearance,.192*lift+tuck*(.261+.052*s*sin(4.12*t-1)))
    const stride=.354*reach-tuck*.407-.27*sin(PI*tuck)
    const bend=.071*lift+.113*charge+.078*tuck
    knee.position.set(0,.34-hip+.5*up,.5*stride+bend)
    boot.position.set(0,h-.34+.5*up,.5*stride-bend)
    boot.rotation.set(pitch,s*(.115-.206*tuck),0)
  })
}

function fishEye(r:Rig,s:number){
  const x=.159*s, y=1.3, z=.653
  const lid=r.joint('blink.'+s,[x,y,z])
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const start=r.positions.length
  r.oval([x,y,z],[.04,.037,.019],0x171522,undefined,16)
  r.coat(start,'ink')
  r.motion(({t,glance,action})=>{
    // Long stare, one abrupt sideways glance, then a delayed blink.
    const phase=t%4.41
    const look=smooth(1.42,1.51,phase)-smooth(2.19,2.27,phase)
    const blink=1-smooth(.037,.134,abs(phase-2.37))
    lid.rotation.set(-.216,s*.486,0,'YXZ')
    lid.scale.y=1-.93*blink
    gaze.position.set(.021*look+.011*glance,.006*action,0)
  })
}

/** Sweep one continuous profile from the upper lip through the dark
 * seam to the lower lip. Only the centre drops into a gulp. */
function fishLip(r:Rig) {
  const lips=r.joint('lips',[0,1.121,.674])
  const lip=r.bind!(0,0)[0]
  const mouth=r.joint('mouth',[0,1.121,.674],lips)
  const jaw=r.bind!(0,0)[0]
  const start=r.positions.length
  // height, relief, jaw weight, pigment
  const profile=[
    [.011,-.031,0,copper],[.023,.004,0,fin],[.02,.021,0,0xff923c],
    [.009,.027,0,fin],[.007,.021,0,ink],[0,.015,.5,ink],[-.007,.021,1,ink],[-.011,.028,1,fin],
    [-.023,.022,1,0xff8435],[-.027,.003,1,fin],[-.016,-.031,1,copper],
  ]
  let weight=0
  r.bind=()=>[lip,jaw,weight]
  r.rings(20,profile.length,(v,u)=>{
    const k=-cos(PI*v), w=sin(PI*v)
    const [y,z,drop]=profile[Math.round(u*profile.length)]
    weight=drop*w*w
    return [.174*k,1.121+.013*k*k+.006*k+w*y,.698-.046*k*k+w*z]
  },(_x,_y,_z,_v,u)=>profile[Math.round(u*profile.length)][3])
  r.coat(start,'enamel')
  r.motion(({t,talk,action,glide})=>{
    const inhale=smooth(.54,.98,sin(4.12*t-.79))
    const open=max(.101*talk,.062*action,.047*glide*inhale)
    mouth.position.y=-open
    lips.scale.x=1-3.93*open
    lips.position.z=.674+.29*open
  })
}

/** The thin copper seal and the little pilot light lift off separately. */
function divingKit(r:Rig) {
  r.at(r.body)
  const rim=r.positions.length
  r.rings(8,40,(v,_,a)=>{
    const up=cos(a), wire=sin(TAU*v)
    return [(.325+.016*wire)*sin(a),1.234+(.258+.016*wire)*up,
      .536+.099*up*up-.038*up+.018*up**3+.023*cos(TAU*v)-.013*wire]
  },(_x,_y,_z,v)=>v<.15||v>.85?0xdc8c42:copper)
  for(const s of sides) {
    r.oval([s*.45,1.187,.252],[.048,.073,.079],copper,[0,s*.271,0])
    r.oval([s*.481,1.19,.272],[.018,.041,.044],teal,[0,s*.32,0],10)
  }
  r.coat(rim,'brass')
  r.prop(rim)
  const lamp=r.positions.length
  r.pillar([0,1.74,.229],.048,.037,.118,copper)
  r.beam([0,1.787,.201],[0,1.787,.333],.045,copper,.063,12)
  r.ring([0,1.787,.333],.055,.009,gold,[0,0,0],16)
  r.coat(lamp,'brass')
  const lens=r.positions.length
  r.oval([0,1.787,.334],[.052,.052,.022],0xffe6a4)
  r.coat(lens,'glass')
  r.prop(lamp)
}

/** A walking koi diver with a brass lamp and a split, flexing tail. */
export function fishArt():Actor {
  const r=new Rig('fish',.54)
  easeGlide(r)
  for(const s of sides)flipper(r,s)
  const skin=r.positions.length
  const {tail,fork}=koi(r)
  r.coat(skin,'shell')
  const fins=r.positions.length
  r.at(r.body)
  plume(r,[0,1.699,.061],[0,2.024,-.287],[0,1.398,-.621],[1,0,0],.108,.043,fin,gold,12)
  for(const s of sides) {
    paddle(r,s)
    caudal(r,fork,s)
  }
  r.coat(fins,'feather')
  for(const s of sides) fishEye(r,s)
  fishLip(r)
  divingKit(r)
  r.motion(({t,step,run,air,action,talk,glide,climb})=>{
    // On land the fork keeps time behind the feet. In water the bank
    // travels back from the shoulders before the two blades fold over.
    const swim=climb===undefined?max(glide,.56*air):0
    const beat=4.12*t
    r.body.rotation.z+=(.028+.281*swim)*sin(beat)+.083*talk
    r.body.rotation.y+=.171*swim*sin(beat)+.117*run*cos(step)
    r.body.rotation.x+=swim*(.244+.074*cos(beat))-.139*run
    r.body.position.y+=.062*swim*sin(beat-.48)-.084*run*sin(step)**2
    tail.rotation.set(.064*sin(beat-.51)-.136*swim+.157*run,
      (.163+.382*swim)*sin(beat-.88)+.24*run*sin(step-.71)+.37*action,
      .166*swim*sin(beat-.88))
    fork.rotation.set(.112*swim*cos(beat-1.71),
      (.195+.382*swim)*sin(beat-1.81)+.21*run*sin(step-1.54),
      .11*sin(beat-1.81)+.248*talk+.23*swim*sin(beat-1.81)-.143*run)
  })
  return r.finish(.39)
}
