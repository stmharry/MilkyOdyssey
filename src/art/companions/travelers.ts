import { CatmullRomCurve3, Vector3 } from 'three'
import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const { sin, cos, max } = Math

/** Blend the continuous leg surface between a moving shoulder/hip and a
 * planted paw. The paw stays in model space, including the weapon socket. */
function plantedPaw(r:Rig, name:string, origin:Point, upper:number) {
  r.at(r.body)
  const body = r.bind!(0,0)[0]
  const paw = r.joint(name,origin,r.body.parent!)
  const foot = r.bind!(0,0)[0]
  r.bind = y=>[foot,body,smooth(origin[1],upper,y)]
  return paw
}

/** Continuous tapered tails, with markings following the bend. */
function curvedTail(r:Rig, path:Point[], width:number, taper:number, color:(v:number)=>number) {
  const spline=new CatmullRomCurve3(path.map(p=>new Vector3(...p)))
  const rows=28
  const centers=spline.getSpacedPoints(rows)
  const {normals,binormals}=spline.computeFrenetFrames(rows,false)
  const p=new Vector3()
  r.rings(rows,12,(v,_,a)=>{
    const i=Math.round(v*rows)
    const radius=width*(1-taper*v*v)*Math.sqrt(1-v**22)
    p.copy(centers[i]).addScaledVector(normals[i],radius*cos(a))
      .addScaledVector(binormals[i],radius*sin(a))
    return [p.x,p.y,p.z]
  },(_,__,___,v)=>color(v))
}

// A bowed smile. Only the middle opens, so the dimples stay against the cheeks.
function smile(r:Rig,y:number,z:number,width:number,tilt=0) {
  const jaw=r.joint('mouth',[0,y,z])
  const mouth=r.bind!(0,0)[0], rest=jaw.position.y
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  r.bind=(_,v)=>[mouth,head,(2*v-1)**2]
  const start=r.positions.length
  r.rings(10,8,(v,_,a)=>{
    const x=2*v-1,d=.016*(1-x**6)
    return [width*x,y+.031*x*x+tilt*x+d*cos(a),z-.01*x*x+d*sin(a)]
  },ink)
  r.coat(start,'ink')
  r.motion(({talk,action})=>{
    jaw.scale.y=1+1.98*talk+action
    jaw.position.y=rest-.019*talk
  })
  r.at(r.head)
}

// Rig.arm ends with the wrist bound for the palm. Find the start of
// that final surface so fur and fabric keep their own finish.
function mitten(r:Rig,s:number,shoulder:Point,wrist:Point,width:number,cloth:number,fur:number) {
  const sleeve=r.positions.length
  const hand=r.arm(s,shoulder,wrist,width,cloth,fur)
  r.coat(sleeve,'cloth')
  const palm=r.bind!(0,0)[0]
  let paw=r.positions.length
  while(paw>sleeve && r.bones[(paw/3-1)*4]===palm)paw-=3
  r.oval([wrist[0]-s*.055,wrist[1]+.043,wrist[2]+.079],[.055,.061,.056],fur,undefined,8)
  r.coat(paw,'fur')
  return hand
}

/** A small, perfectly sincere hello. He still expects full price. */
export function mouseArt():Actor {
  const r=new Rig('mouse',.423,.963)
  const fur=0xffd632, peach=0xffb579
  const coat=r.positions.length
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  // Carry the weight low, with one uninterrupted curve into the cheeks.
  r.bind=y=>[body,head,smooth(.77,1.08,y)]
  r.lathe([[.173,.04],[.215,.292,.261],[.352,.482,.432,.017],
    [.575,.558,.498,.032],[.78,.538,.485,.037],[.988,.493,.449,.043],
    [1.137,.469,.431,.048],[1.29,.446,.391,.046],
    [1.452,.376,.321,.033],[1.582,.243,.208,.018],[1.637,.125,.109,.014],[1.654,.001,.001,.012]],
    wash(0xffbc19,0xffe659,.23,1.37),24)
  r.coat(coat,'fur')
  r.at(r.body)
  const pack=r.positions.length
  r.oval([0,.731,-.342],[.354,.324,.245],0x995031,undefined,14)
  r.oval([0,.797,-.485],[.327,.177,.121],0xc87637)
  for(const s of sides)r.pillar([s*.233,.965,-.432],.111,.111,.061,leather,10,[0,0,Math.PI/2])
  r.coat(pack,'leather')
  const roll=r.positions.length
  r.pillar([0,.965,-.432],.101,.101,.855,ivory,12,[0,0,Math.PI/2])
  r.coat(roll,'cloth')
  const buckle=r.positions.length
  r.oval([0,.725,-.602],[.059,.058,.024],gold,undefined,10)
  r.coat(buckle,'brass')
  r.prop(pack)

  let hello=0,wave=0
  r.motion(({t,step,run,air,action,charge})=>{
    const still=(1-run)*(1-air)*(1-action)*(1-charge)
    const beat=t%3.72
    hello=still*smooth(.08,.47,beat)*(1-smooth(1.37,1.8,beat))
    // Two little sweeps, then leave the hand up for a beat.
    const phase=smooth(.42,1.32,beat)
    wave=hello*sin(4*Math.PI*phase)
    r.body.position.x=.056*run*sin(step)
    r.body.rotation.z-=.095*run*sin(step)
    r.head.rotation.x+=.077*still*smooth(1.41,1.65,beat)*(1-smooth(1.7,2.02,beat))
  })
  for(const s of sides) {
    const x=s*.269
    const foot=plantedPaw(r,'boot.'+s,[x,.097,0],.372)
    const leg=r.positions.length
    r.lathe([[.064,.083,.083,0,x],[.162,.121,.11,0,x],
      [.324,.141,.149,0,x],[.41,.043,.05,0,x]],fur,12)
    r.at(foot)
    r.oval([x,.098,.058],[.167,.098,.217],0xffc12b,[0,s*.25,0])
    r.coat(leg,'fur')
    r.motion(({step,run,air})=>{
      const lift=run*max(0,s*sin(step))
      foot.position.set(x+s*.05*air,.098+.105*lift+.094*air,
        -s*(.163*run*cos(step)+.106*air))
      foot.rotation.x=.26*lift+.224*air
    })
    const paw=r.positions.length
    const hand=mitten(r,s,[s*.422,.864,.065],[s*.594,.55,.208],.108,fur,fur)
    r.coat(paw,'fur')
    if(s>0) {
      const handle=r.positions.length
      r.beam([.578,.454,.208],[.623,.72,.208],.029,leather)
      r.coat(handle,'leather')
      const frame=r.positions.length
      r.ring([.641,.819,.208],.106,.02,gold,[0,.23,0],16)
      r.coat(frame,'brass')
      const lens=r.positions.length
      r.beam([.552,.85,.229],[.595,.902,.218],.011,ivory)
      r.coat(lens,'glass')
      r.prop(handle)
    }
    const elbow=hand.parent!,arm=elbow.parent!
    r.motion(({run,step,action,air,charge})=>{
      const rest=(1-action)*(1-air)*(1-run)*(1-charge)
      elbow.rotation.y=-s*.45*run*(1-s*cos(step))
      if(s>0) {
        elbow.rotation.x-=.23*rest
        hand.rotation.z=-.48*rest-.62*run
      } else {
        // Turn the palm out while the elbow lifts, keeping the grip live.
        arm.rotation.x*=1-hello
        arm.rotation.z-=1.32*hello
        elbow.rotation.x*=1-hello
        elbow.rotation.z=-1.06*hello+.39*wave
        hand.rotation.x*=1-hello
        hand.rotation.y=.6*hello
        hand.rotation.z=2.38*hello-.15*wave
        hand.scale.y+=.29*hello
        hand.scale.z-=.28*hello
      }
    })
    const ear=mouseEar(r,s,fur,peach)
    const {lid,gaze}=appraisingEye(r,s)
    r.motion(({t,step,run,air,charge,action,climb})=>{
      ear.rotation.set(-.34*run-.46*air,
        s*(.12+.24*run+.29*charge),
        s*(-.12*action-.16*air+.14*s*sin(step)*run+.032*sin(3*t)),'ZXY')
      const blink=1-smooth(.025,.113,Math.abs(t%3.72-2.68))
      lid.rotation.set(-.29,s*.47,0,'YXZ')
      lid.scale.y=1-.91*blink
      gaze.position.y=climb!==undefined ? .014 : -.007*run+.009*air
    })
  }
  const tail=r.joint('curl',[0,.362,-.245],r.body)
  const start=r.positions.length
  curvedTail(r,[[0,.362,-.245],[-.126,.263,-.593],[-.542,.198,-.788],
    [-.874,.264,-.736],[-.968,.435,-.624],[-.913,.511,-.54],[-.815,.453,-.512]],
    .039,.637,v=>v>.67 ? 0xffcb95 : peach)
  r.motion(({t,step,run})=>{tail.rotation.set(.09,.24*sin(3*t)+run*.15*cos(step),0)})
  r.coat(start,'fur')
  const jaw=r.joint('mouth',[0,1.127,.483])
  const line=r.positions.length
  const mouth=r.bind!(0,0)[0],rest=jaw.position.y
  r.bind=(_,v)=>[mouth,head,(2*v-1)**2]
  r.rings(12,8,(v,_,a)=>{
    const x=2*v-1,d=.013*(1-x**8)
    return [.108*x,1.127+.016*x*x+d*cos(a),.483-.014*x*x+d*sin(a)]
  },ink)
  r.coat(line,'ink')
  r.motion(({talk})=>{
    jaw.position.y=rest-.018*talk
    jaw.scale.y=1+1.66*talk
  })
  return r.finish(.68)
}

/** Only the back of each round cup narrows into the hinge. */
function mouseEar(r:Rig,s:number,fur:number,peach:number) {
  const ear=r.joint('fan.'+s,[s*.356,1.491,.014])
  const fan=r.positions.length
  const bowl=[[0,-.048],[.161,-.026],[.235,.025],[.265,.084],
    [.291,.098],[.316,.073],[.324,.012],[.281,-.075],[.164,-.126],[0,-.143]]
  const lining=wash(peach,0xf38c54,1.58,.34)
  r.rings(bowl.length-1,28,(v,_,a)=>{
    const [radius,z]=bowl[Math.round(v*(bowl.length-1))]
    const dx=sin(a)*radius,dy=cos(a)*radius
    const root=smooth(.113,.263,-s*.805*dx-.593*dy)*smooth(.48,.78,v)
    return [s*(.633-.146*root)+dx,1.727+dy-.114*root,.014+z+.055*root]
  },(x,y,_,v)=>v<.36 ? lining(x,y) : v<.5 ? 0xffe66b : fur)
  r.coat(fan,'fur')
  if(s<0) {
    const hoop=r.positions.length
    r.ring([-.797,1.411,.039],.049,.013,gold,[0,-.37,0],12)
    r.coat(hoop,'brass')
    r.prop(hoop)
  }
  return ear
}

/** A pair of round ink dots, set flush with the slope of the face. */
function appraisingEye(r:Rig,s:number) {
  const x=s*.216,y=1.29,z=.386
  const lid=r.joint('blink.'+s,[x,y,z])
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const eye=r.positions.length
  const cup=[[0,.023],[.81,.017],[1,.006],[1.03,-.034]]
  r.rings(cup.length-1,20,(v,_,a)=>{
    const [size,d]=cup[Math.round(v*(cup.length-1))]
    return [x+.061*size*sin(a),y+.058*size*cos(a),z+d]
  },ink)
  r.coat(eye,'enamel')
  return {lid,gaze}
}

/** One long stare, a paw creeping off the ground, then a very undignified
 * lunge. The wrist and eyes use the same beat even when the frame rate drops. */
function catStalk(r:Rig) {
  const beat={lean:0,reach:0,startle:0,glance:0}
  r.motion(({t,air,action,run,charge,climb,talk})=>{
    const idle=climb===undefined ? (1-air-run)*(1-action)*(1-charge)*smooth(.11,0,talk) : 0
    const phase=t%4
    beat.glance=2*(smooth(1.5,1.61,phase)-smooth(3.23,3.43,phase))-1
    beat.lean=idle*(smooth(1.64,1.99,phase)-smooth(2.53,2.78,phase))
    beat.reach=idle*(smooth(2.04,2.2,phase)-smooth(2.62,3,phase))
    beat.startle=idle*(smooth(2.38,2.49,phase)-smooth(2.66,2.93,phase))
  })
  return beat
}

/** The paw stays in model space for the climbing grip and weapon socket.
 * Tuck the elbows into the belly until one paw creeps out in front. */
function catPaw(r:Rig,s:number,front:boolean,beat:ReturnType<typeof catStalk>) {
  const x=s*(front ? .432 : .362), z=front ? .704 : -.559
  const diagonal=front ? s : -s
  const paw=front ? r.joint('hand.'+s,[x,.125,z],r.body.parent!)
    : plantedPaw(r,'boot.'+s,[x,.125,z],.899)
  r.motion(({run,step,action,punch,air,climb,talk})=>{
    if(climb!==undefined){
      const reach=diagonal*sin(climb), lift=max(0,diagonal*cos(climb))
      paw.position.set(x+s*.068*lift,(front ? 1.191 : .346)+(front ? .324 : .192)*reach,
        (front ? .78 : .363)-.199*lift)
      paw.rotation.set(front ? -1.19 : -.75,s*.125,-s*.17*lift)
      return
    }
    const lift=max(0,diagonal*sin(step))*run
    const strike=front&&s*punch>=0 ? action : 0
    const lead=front&&s>0
    const swipe=lead ? beat.reach : 0
    const curl=lead ? .128*beat.lean+.148*talk : 0
    paw.position.set(x+s*(.075*air+.235*strike)-.205*swipe,
      .125+.154*lift+air*(front ? .317 : .206)+.694*strike+curl+.089*swipe,
      z-diagonal*cos(step)*run*.285+air*(front ? .294 : -.241)+1.11*strike
        +.047*diagonal*(1-run)*(1-action)+1.04*swipe-.35*curl)
    paw.rotation.set(.245*lift-.161*strike-.24*air+1.72*curl-.39*swipe,
      s*.078-.29*swipe-.21*s*strike,-s*.84*curl)
  })
  const start=r.positions.length
  if(front) {
    const arm=r.joint('foreleg.'+s,[x,.125,z],r.body.parent!)
    const span=new Vector3()
    r.lathe([[.071,.058,.065,z,x],[.138,.114,.135,z-.015,x],
      [.295,.133,.137,z-.069,x+s*.022],[.452,.158,.158,z-.107,x+s*.053],
      [.629,.172,.181,z-.078,x+s*.047],[.813,.142,.146,z,x],
      [.922,.001,.001,z,x-s*.065]],wash(0xffcd3f,0xffda51,.14,.6),16)
    r.motion(()=>{
      span.set(s*.367,.017,.351).applyQuaternion(r.body.quaternion).add(r.body.position).sub(paw.position)
      arm.position.copy(paw.position)
      arm.rotation.set(Math.atan2(span.z,span.y),0,-Math.atan2(span.x,Math.hypot(span.y,span.z)))
      arm.scale.y=span.length()/.74
    })
  } else {
    r.lathe([[.068,.044,.063,z,x],[.149,.111,.129,z-.046,x],
      [.256,.138,.164,z-.085,x],[.386,.169,.214,z-.04,x],
      [.565,.207,.254,z+.072,x],[.775,.179,.234,z+.11,x*.93],
      [.898,.001,.001,z+.095,x*.84]],wash(0xffc639,0xffd84d,.135,.62),16)
  }
  r.at(paw)
  const spread=front ? .089 : .076
  r.oval([x,.117,z+.045],front ? [.149,.112,.158] : [.138,.105,.152],0xffd84b)
  r.coat(start,'fur')
  for(let i=-1;i<=1;i++) {
    const toe=r.positions.length
    const tx=x+spread*i, tz=z+.152-.025*i*i
    r.oval([tx,.082,tz],front ? [.076,.081,.097] : [.069,.078,.081],
      0xffda4b,[0,.13*i,0],12)
    r.coat(toe,'fur')
    if(front) {
      const hooks=r.positions.length
      const claw=r.joint('hook.'+s+'.'+i,[tx,.088,tz+.02],paw)
      r.lathe([[.038,.001,.002,tz+.172,tx],[.089,.019,.025,tz+.15,tx],
        [.127,.024,.04,tz+.099,tx],[.135,.009,.022,tz+.059,tx]],ivory,12,1)
      r.motion(({air,action,climb,punch})=>{
        const catchHold=climb===undefined ? max(s*punch<0 ? 0 : action,air,s>0 ? beat.reach : 0)
          : .81+.19*s*sin(climb)
        claw.scale.set(1,.49+.51*catchHold,.157+.89*catchHold)
        claw.rotation.x=.15*catchHold
      })
      r.coat(hooks,'enamel')
      r.at(paw)
    }
  }
  r.at(r.body)
}

/** A nearly circular iris with a dark, low-set pupil. Leave the rims
 * sewn to the face while the eyes notice something a beat before the paw. */
function catEye(r:Rig,s:number,beat:ReturnType<typeof catStalk>) {
  const x=s*.24,y=1.394,z=.648
  const lid=r.joint('blink.'+s,[x,y,z])
  const rim=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const pupil=r.bind!(0,0)[0]
  const eye=r.positions.length
  const bands=[[0,.044],[.055,.039],[.062,.037],[.068,.034],
    [.094,.021],[.108,.009],[.114,-.005],[.119,-.05]]
  r.bind=(_,v)=>[pupil,rim,smooth(.3,.72,v)]
  r.rings(bands.length-1,24,(v,_,a)=>{
    const [w,d]=bands[Math.round(v*(bands.length-1))]
    return [x+w*sin(a),y+1.055*w*cos(a),z+d]
  },(_,py,__,v)=>v<.41 ? 0x050607 : v>.8 ? 0x6b8d36 : py>y ? 0x99c44f : 0xcce86f)
  r.at(gaze)
  r.oval([x-.024,y+.029,z+.042],[.009,.009,.004],0xfffadc,undefined,6)
  r.coat(eye,'enamel')
  r.motion(({t,climb})=>{
    const blink=1-smooth(.035,.141,Math.abs(t%4-3.13))
    lid.rotation.set(-.38,s*.467,0,'YXZ')
    lid.scale.y=(1-.946*blink)*(1-.07*beat.lean+.123*beat.startle)
    gaze.position.set(-s*.003+.019*beat.glance,climb!==undefined ? .013 : -.011,-.026*blink)
    gaze.scale.set(1+.145*beat.startle,1+.145*beat.startle,1)
  })
  r.at(r.head)
}

/** Hold the ends of the little line on the cheek as the centre opens. */
function catMouth(r:Rig) {
  const y=1.227,z=.772
  const jaw=r.joint('mouth',[0,y,z])
  const mouth=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  const start=r.positions.length
  r.bind=(_,v)=>[mouth,head,(2*v-1)**2]
  r.rings(12,12,(v,_,a)=>{
    const u=2*v-1,d=.009*(1-u**6)
    return [.093*u,y+.005*u*u+d*cos(a),z-.01*u*u+d*sin(a)]
  },0x522b14)
  r.coat(start,'ink')
  r.motion(({talk})=>{jaw.scale.y=1+3.6*talk})
}

/** Two short, folded ears set into the crown. */
function catEar(r:Rig,s:number,beat:ReturnType<typeof catStalk>) {
  const ear=r.joint('point.'+s,[s*.278,1.522,.263])
  const start=r.positions.length
  const folds=[[0,.293,0xe79d2a],[.56,.341,0xf4b235],[.76,.364,0xffc542],
    [.81,.373,0xffec80],[1,.331,0xffe358],[.94,.236,0xffd842],[0,.139,0xffdf56]]
  r.rings(folds.length-1,20,(v,_,a)=>{
    const [size,d]=folds[Math.round(v*(folds.length-1))]
    const up=cos(a)*size,side=sin(a)*size
    return [s*(.309+.071*up)+.147*side*(1-.68*up),
      1.653+.177*up+.012*up*up,d-(d-.258)*max(0,up)**2-s*.042*side]
  },(_,__,___,v)=>folds[Math.round(v*(folds.length-1))][2])
  r.coat(start,'fur')
  r.motion(({t,action,run})=>{
    ear.rotation.z=s*(.092*sin(t*4+s)**11-.216*action-.12*beat.lean+.197*beat.startle)
    ear.rotation.x=-.25*run-.23*action-.147*beat.lean
  })
  r.at(r.head)
}

/** The body, chin and forehead are one continuous skin. Roll the face
 * over the shoulders without dragging the planted belly along with it. */
export function catArt():Actor {
  const r=new Rig('cat',.656,1.015)
  const beat=catStalk(r)
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  r.bind=y=>[body,head,smooth(.72,1.217,y)]
  const coat=r.positions.length
  r.lathe([[.114,.001,.001,.063],[.163,.37,.523,.052],[.259,.562,.827,-.043],
    [.461,.684,.967,-.08],[.683,.713,1.012,-.099],[.889,.663,.957,-.104],
    [1.059,.601,.86,-.044],[1.178,.548,.728,.055],[1.29,.51,.559,.185],
    [1.394,.462,.433,.264],[1.528,.387,.343,.301],[1.623,.259,.233,.302],
    [1.676,.119,.106,.301],[1.688,.001,.001,.3]],
    wash(0xffc43a,0xffec72,.092,1.31),36)
  r.coat(coat,'fur')
  const sash=r.positions.length
  const moss=0x42b693
  r.lathe([[.887,.682,.99,-.111],[.942,.663,.961,-.093],[.996,.646,.923,-.072]],moss,32,1)
  r.oval([.604,.943,-.323],[.087,.092,.097],moss,undefined,12)
  r.coat(sash,'cloth')
  const knot=r.positions.length
  r.rock([.667,.953,-.341],[.054,.071,.067],gold,[0,.27,.165])
  r.coat(knot,'brass')
  r.prop(sash)

  const tail=r.joint('balance',[0,.616,-.934],r.body)
  const root=r.bind!(0,0)[0]
  const brush=r.joint('plume',[-.912,.622,-1.293],tail)
  const tip=r.bind!(0,0)[0]
  r.bind=(_,v)=>[root,tip,smooth(.33,.83,v)]
  const curl=r.positions.length
  curvedTail(r,[[0,.616,-.934],[-.268,.508,-1.211],[-.658,.486,-1.309],
    [-.912,.622,-1.293],[-1.031,.913,-1.241],[-.965,1.159,-1.143],[-.804,1.214,-1.112]],
    .115,.32,v=>v>.9 ? 0xffeb77 : 0xffd843)
  r.coat(curl,'fur')
  r.motion(({t,run,air,action,step,climb})=>{
    // The round underside leaves little room to duck. Send the rest
    // of the movement into the neck once the belly is close to the floor.
    r.body.position.y-=.077*run*sin(step)**2+.026*beat.lean
    const dip=max(0,.633-r.body.position.y)
    r.body.position.y+=dip
    const pitch=.034-.048*run+.096*beat.lean
    r.body.rotation.x=Math.min(.183,.65*r.body.rotation.x+pitch)
    r.head.position.set(-.065*beat.lean,.359-.125*beat.lean+.054*beat.startle-dip,.128*beat.lean+.052*action)
    r.head.rotation.x-=pitch-.028*run+.047+.061*beat.startle
    r.head.rotation.z+=.093-.267*beat.lean+.185*beat.startle
    r.head.rotation.y+=.077*beat.lean
    if(climb!==undefined){
      r.body.rotation.x=-.291
      r.body.rotation.y=.14*cos(climb)
      r.head.rotation.x=-.16
      r.head.rotation.z=.102*sin(climb+.56)
    }
    tail.rotation.set(.031+.18*air,.103*sin(t*2)+.093*action,.041*cos(t*2.3)-.586*beat.startle+.064*run)
    brush.rotation.set(.116*sin(t*2-.85),.147*sin(t*2-.68),-.11*cos(t*2.3-.61)+.193*run+.89*beat.startle)
  })
  for(const s of sides) {
    catPaw(r,s,false,beat)
    catPaw(r,s,true,beat)
    catEar(r,s,beat)
  }
  for(const s of sides)catEye(r,s,beat)
  catMouth(r)
  return r.finish(.76)
}

/** A fixed stare above two spring-loaded heels. */
export function rabbitArt():Actor {
  const r=new Rig('rabbit',.677,1.258)
  const honey=0xffd439, shade=0xf79a26, red=0xd52f26
  // One outline from the seat to the crown. Turn the face above the
  // shoulders without a seam at the neck when the trunk tips into a dash.
  const trunk=r.bind!(0,0)[0]
  r.at(r.head)
  const skull=r.bind!(0,0)[0]
  r.bind=y=>[trunk,skull,smooth(.959,1.403,y)]
  r.lathe([[.159,.001],[.19,.323,.319,-.016],[.271,.503,.466,-.012],
    [.451,.607,.539,.002],[.639,.614,.557,.013],[.859,.565,.509,.016],
    [1.072,.452,.399,.003],[1.19,.414,.374,.007],[1.303,.441,.408,.036],
    [1.455,.501,.459,.064],[1.611,.489,.446,.058],[1.771,.4,.367,.04],
    [1.891,.238,.225,.026],[1.94,.001,.001,.021]],wash(shade,honey,.168,.783),28)
  const puff=r.joint('puff',[0,.472,-.439],r.body)
  r.oval([0,.511,-.539],[.183,.178,.166],honey,[-.33,0,0],16)
  r.coat(0,'fur')

  // Gather with both feet under the belly, then throw the heels back
  // together. The stare stays level through the whole bound.
  let launch=0,flight=0,gather=0,takeoff=0,last=0,trail=0
  r.motion(({t,step,run,air,charge,carry})=>{
    gather=run*max(0,-cos(step))**2
    launch=run*smooth(.04,.934,-sin(step))
    // The air pose has no jump counter. Bunch the heels once between
    // two pushes, timed from lift-off even if the player jumped at rest.
    if(air<.15)takeoff=t
    const recoil=1-smooth(.018,.149,Math.abs(t-takeoff-.303))
    // Tuck in for an ordinary bound. Straighten while being carried so
    // the courier hangs from the ear tips instead of sprinting in mid-air.
    flight=air*(.97-.566*recoil)*(1-carry)
    // Tip drag follows both pushes, easing off through the landing.
    const load=.36*run+.64*launch+flight
    trail+=(load-trail)*(1-Math.exp(-10*(t-last)))
    last=t
    const drive=launch+flight
    const lean=.51*run+.48*launch+1.033*flight+.21*charge
    r.body.position.y+=.086*drive-.116*gather-.058*run*sin(step)**2
    r.body.rotation.x+=lean
    r.body.rotation.y+=.165*run*cos(step)
    r.head.rotation.x-=lean+.19*air+.27*charge+.04*run
    r.head.rotation.z*=.33
    r.head.position.z=.189*drive+.052*run
    r.head.position.y=.581+.131*drive-.085*gather
    puff.rotation.x=.56*drive-.31*gather
  })

  r.at(r.body)
  const scarf=r.positions.length
  r.lathe([[1.079,.437,.386,.006],[1.105,.458,.421,.007],
    [1.19,.436,.401,.008],[1.218,.408,.366,.009]],red,28,1)
  r.coat(scarf,'cloth')
  const bag=r.positions.length
  r.beam([-.211,1.16,.352],[.012,.868,.531],.036,leather)
  r.beam([.012,.868,.531],[.124,.518,.557],.036,leather)
  r.oval([.107,.522,.566],[.198,.146,.079],leather,[0,.32,-.105])
  r.oval([.123,.568,.625],[.179,.092,.048],0xb56836,[0,.32,-.105])
  r.coat(bag,'leather')
  const stamp=r.positions.length
  r.oval([.137,.526,.669],[.051,.053,.019],red,[0,.32,0],10)
  r.coat(stamp,'enamel')
  r.prop(scarf)
  for(const s of sides) {
    const ribbon=r.joint('streamer.'+s,[0,1.154,-.354],r.body)
    const silk=r.positions.length
    r.rings(7,12,(v,_,a)=>{
      const width=.028+.068*sin(Math.PI*v)**.56
      return [s*(.032+.298*v)+width*sin(a),1.154-.222*v+.063*sin(5*v+s)+.025*cos(a),
        -.354-(s>0 ? .82 : .624)*v]
    },s<0 ? red : 0xfd582c)
    r.coat(silk,'cloth')
    r.prop(silk)
    r.motion(({t,air,run,step})=>{
      ribbon.rotation.x=.132*sin(t*4+s)-.61*air-run*(.246+.214*launch-.125*cos(step+s))
      ribbon.rotation.y=.083*sin(t*4+s)-s*.112
    })
    courierHeel(s)
    courierPaw(s)
    courierEar(s)
    courierEye(s)
  }

  // Leave the corners and gaze still. Even dialogue barely parts the lips.
  const twitch=r.joint('twitch',[0,1.456,.527])
  const jaw=r.joint('mouth',[0,1.456,.527],twitch)
  const lip=r.bind!(0,0)[0]
  const start=r.positions.length
  r.bind=(_,v)=>[lip,skull,(2*v-1)**2]
  r.rings(12,6,(v,_,a)=>{
    const x=2*v-1, d=.013*Math.sqrt(1-x**8)
    return [.118*x,1.456+.011*x*x+d*cos(a),.527-.013*x*x+d*sin(a)]
  },ink)
  r.coat(start,'ink')
  r.motion(({talk})=>{
    jaw.scale.y=1+.75*talk
    jaw.position.y=-.009*talk
  })
  return r.finish(.79)

  function courierHeel(s:number) {
    const x=s*.318
    const foot=plantedPaw(r,'boot.'+s,[x,.092,-.023],.598)
    const leg=r.positions.length
    r.lathe([[.061,.071,.077,-.023,x],[.134,.131,.145,-.056,x],
      [.247,.223,.232,-.063,x*1.08],[.388,.263,.269,-.037,x*1.12],
      [.523,.217,.207,-.044,x*1.08],[.64,.015,.02,-.038,x*.93]],
      wash(shade,honey,.027,.54),16)
    r.at(foot)
    // Paint the pink directly into the underside, inside the rolled edge.
    r.lathe([[.002,.001,.001,.046,x],[.003,.103,.151,.05,x],
      [.014,.145,.203,.05,x],[.026,.162,.224,.049,x],
      [.064,.193,.255,.051,x],[.112,.196,.25,.045,x],
      [.158,.16,.205,.019,x],[.183,.08,.123,-.014,x],[.192,.001,.001,-.022,x]],
      (_,y)=>y<.02?0xf48682:honey,20,1)
    r.coat(leg,'fur')
    r.motion(({step,run,air,charge})=>{
      const kick=launch+flight
      const reach=run*max(0,sin(step))
      foot.position.set(x+s*(.066*charge+.091*air+.054*gather),
        .092+.568*launch+.635*flight+.042*air+.115*reach,
        -.023+.342*reach-.973*launch-1.136*flight+.041*charge)
      foot.rotation.set(1.72*kick+.29*(air-flight)-.299*reach,s*(.252-.18*kick),s*.135*kick)
    })
  }

  function courierPaw(s:number) {
    const arm=r.joint('arm.'+s,[s*.397,1.051,.183],r.body)
    const upper=r.bind!(0,0)[0]
    const elbow=r.joint('elbow.'+s,[s*.469,.873,.383],arm)
    const lower=r.bind!(0,0)[0]
    const hand=r.joint('hand.'+s,[s*.405,.749,.517],elbow)
    const palm=r.bind!(0,0)[0]
    const start=r.positions.length
    r.bind=y=>y>.873 ? [lower,upper,smooth(.873,1.018,y)] : [palm,lower,smooth(.749,.873,y)]
    r.lathe([[.625,.001,.001,.523,s*.388],[.649,.069,.074,.529,s*.395],
      [.732,.108,.104,.517,s*.405],[.812,.107,.118,.46,s*.443],
      [.873,.115,.126,.383,s*.469],[.973,.125,.138,.276,s*.45],
      [1.056,.092,.114,.199,s*.412],[1.114,.018,.022,.146,s*.37]],
      wash(shade,honey,.58,.312),14)
    r.at(hand)
    r.oval([s*.35,.728,.576],[.052,.068,.049],honey,[.37,0,-s*.383],10)
    r.coat(start,'fur')
    r.motion(({t,talk,run,air,action,punch,charge})=>{
      const reach=action*(s*punch<0 ? .19 : 1)
      const stream=(1.086*run+.474*launch+1.666*air)*(1-action)
      arm.rotation.set(stream-1.15*reach-.23*talk+.21*charge,
        s*.145*reach,s*(.044+.03*sin(t*2+s)+.464*stream+.24*talk))
      elbow.rotation.x=-.14*talk-.24*reach-.155*gather+.17*stream
      hand.rotation.set(.121-.38*stream+.33*reach,0,-s*(.131+.21*talk))
    })
  }

  function courierEar(s:number) {
    // Stagger the sockets fore and aft so the two scoops read in profile.
    const z=s*.068
    const ear=r.joint('sail.'+s,[s*.196,1.812,z])
    const base=r.bind!(0,0)[0]
    const fold=r.joint('fold.'+s,[s*.231,2.39,z],ear)
    const tip=r.bind!(0,0)[0]
    const start=r.positions.length
    r.bind=(_,v)=>[base,tip,smooth(.39,.73,v)]
    r.rings(16,20,(v,_,a)=>{
      const height=.5-.5*cos(Math.PI*v)
      const width=.157*sin(Math.PI*v)*(.851+.258*v)
      const front=cos(a), cup=.44*max(0,front)**5
      return [s*(.196+.068*height)+width*sin(a),1.812+1.105*height,
        z+.043*height*height+width*(.654*front-cup)]
    },(_,__,___,v,u)=>v>.25&&v<.813&&(u<.135||u>.865) ? 0xffa16a : honey)
    r.coat(start,'fur')
    if(s<0){
      r.at(ear)
      const tie=r.positions.length
      r.oval([-.212,2.079,z],[.152,.043,.101],red,[0,0,.09])
      r.coat(tie,'cloth')
      const stud=r.positions.length
      r.oval([-.353,2.058,z+.018],[.047,.051,.047],gold,undefined,10)
      r.coat(stud,'brass')
      r.prop(tie)
    }
    r.motion(({t,run,air,charge,carry})=>{
      const wind=run+air
      const sweep=.24*run+.19*launch+.43*flight+.17*charge
      ear.rotation.set(s*.112-sweep+.021*sin(2*t+s),s*.103,
        -s*(.153-.032*s+.093*wind))
      fold.rotation.x=-.24*trail+.074*gather
      fold.rotation.z=-s*.044*trail
      ear.rotation.x+=(-.114-ear.rotation.x)*carry
      ear.rotation.z+=(s*.065-ear.rotation.z)*carry
      fold.rotation.x*=1-carry
    })
  }

  function courierEye(s:number) {
    const center:Point=[s*.251,1.56,.449]
    const lid=r.joint('blink.'+s,center)
    r.joint('gaze.'+s,center,lid)
    // Concentric rows keep the thin iris intact on the compact mesh.
    const start=r.positions.length
    const rows=[[.001,-.026],[.067,-.015],[.078,.006],[.072,.022],
      [.055,.03],[.05,.032],[.001,.039]]
    r.rings(6,20,(v,_,a)=>{
      const [radius,depth]=rows[Math.round(6*v)]
      return [center[0]+radius*cos(a),center[1]+1.04*radius*sin(a),center[2]+depth]
    },(_,__,___,v)=>v>.7 ? ink : 0x74a837)
    r.coat(start,'enamel')
    lid.rotation.set(-.166,s*.51,0,'YXZ')
    r.motion(({t})=>{
      const blink=1-smooth(.022,.101,Math.abs(t%3.98-2.65))
      lid.scale.y=1-.918*blink
    })
  }
}
