import * as T from 'three'
import { clamp, mix, smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point, Profile } from '../mesh.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { abs, sin, cos, PI } = Math
const yolk = 0xffc531, apricot = 0xec8721, cocoa = 0x583738
const hip=.623, neck=1.394
const midnight = 0x22203f, pool = 0x127778, mint = 0x82ffda, coral = 0xfa6541

/** Both necks turn in one continuous skin. Feather the lighter underside
 * into the flanks without an extra panel or a seam through the bend. */
function skin(r:Rig, profile:Profile[], neck:number, chin:number, belly:Point) {
  r.at(r.body)
  const body = r.bind!(0,0)[0]
  r.at(r.head)
  const head = r.bind!(0,0)[0]
  r.bind = y => [body,head,smooth(neck,chin,y)]
  const [cy,rx,ry] = belly
  const coat = wash(apricot,yolk,cy-ry,ry+.1), cream = new T.Color(0xffdf89)
  const start=r.positions.length
  r.lathe(profile,(x,y,z)=>{
    const warmth = smooth(.13,.35,z)*smooth(1,.27,Math.hypot(x/rx,(y-cy)/ry))
    return coat(x,y).lerp(cream,warmth)
  },40,3)
  r.coat(start,'shell')
  r.at(r.head)
  return start
}

type Expression = { glance:number; lift:number; grin:number }

/** Turn the whole lens into the slope of each cheek. The pupil travels
 * inside a narrow honey-coloured rim and sinks behind the lid on a blink. */
function eyes(r:Rig, young:boolean, cue:Expression) {
  for(const s of sides){
    const x=s*(young?.21:.181), y=young?1.204:1.935, z=young?.4:.405
    const w=young?.127:.112, h=young?.147:.097
    const lid=r.joint('blink.'+s,[x,y,z])
    const start=r.positions.length
    r.oval([x,y,z],[w,h,.052],wash(young?0xffe990:0xe5b552,young?0x879c42:0x52652b,y-h,h*1.63),undefined,20)
    const gaze=r.joint('gaze.'+s,[x,y,z],lid)
    r.oval([x,y,z+.033],[w*.8,h*.87,.035],wash(0x59302c,ink,y-h,h*.84),undefined,18)
    r.oval([x-w*.28,y+h*.34,z+.062],[w*.178,w*.19,.009],0xfffbed,undefined,10)
    r.oval([x+w*.37,y-h*.35,z+.059],[.009,.01,.006],0xffd385,undefined,8)
    r.coat(start,'glass')
    r.motion(({t,action,charge})=>{
      const blink=smooth(.103,.018,abs(t%3.98-2.65))
      lid.rotation.set(young?-.136:-.218,s*.45,s*(young?.072:.225),'YXZ')
      lid.scale.set(1-.067*blink,(1-.9*blink)*(1-.16*action-.11*charge),1-.59*blink)
      gaze.position.set(w*(cue.glance-.05*s),h*cue.lift,-.046*blink)
    })
    if(young)continue
    const brow=r.joint('brow.'+s,[s*.181,2.021,.37])
    const hair=r.positions.length
    r.rings(12,8,(v,_,a)=>{
      const u=2*v-1, d=.025*(1-.33*s*u)*Math.sqrt(1-u*u)
      return [s*.181+.125*u,2.03-.025*u*u-d*sin(a),.37-.024*u*u+d*cos(a)]
    },cocoa)
    r.coat(hair,'ink')
    r.motion(({action,talk})=>{
      const rise=s<0?.017*talk+.013*cue.glance:0
      brow.position.y=2.021-neck+rise-.009*action
      brow.position.z=.37-.65*rise
      brow.rotation.set(-.53,s*.61,s*(.32+.13*action-.05*talk),'YXZ')
    })
  }
  r.at(r.head)
}

/** Keep the smile corners on the muzzle when the jaw drops. */
function lip(r:Rig,y:number,z:number,w:number,bend:number,cue:Expression) {
  const head = r.bind!(0,0)[0]
  const jaw = r.joint('mouth',[0,y,z])
  const lower = r.bind!(0,0)[0]
  let weight = 0
  r.bind = () => [head,lower,weight]
  const start=r.positions.length
  r.rings(20,12,(v,_,a)=>{
    const u = 2*v-1, radius = .015*(1-.94*u*u)
    weight = (1-cos(a))*.5*(1-u*u)
    return [u*w,y+bend*u*u+radius*cos(a),z-(bend>0?.034:.025)*u*u+radius*sin(a)]
  },ink)
  r.coat(start,'ink')
  const {y:rest,z:depth} = jaw.position
  r.motion(({talk,action})=>{
    const open = clamp(talk+.3*action+cue.grin)
    jaw.position.y = rest-open*(bend>0?.089:.047)
    jaw.position.z = depth-open*(bend>0?.016:.018)
  })
  r.at(r.head)
}

/** A small sidestep on the left foot. Look first, balance with the arms,
 * show the other sole, then break into a grin as the foot comes down. */
function skip(r:Rig) {
  const cue={glance:0,lift:0,grin:0,step:0,reach:0,balance:0,answer:0}
  const beat=(phase:number,a:number,b:number,c:number,d:number)=>smooth(a,b,phase)-smooth(c,d,phase)
  r.motion(({t,run,step,action,air,charge,climb})=>{
    const idle=climb===undefined?1-clamp(run+action+air+charge):0
    const phase=(t+2.11)%4.6
    // Watch, crouch, overshoot the step. The first arm only catches up
    // after the knee is up. The other copies it a beat too late.
    const shift=idle*beat(phase,.3,.89,2.6,3.19)
    const dip=idle*beat(phase,2.39,2.64,2.65,3.01)
    cue.step=idle*beat(phase,.7,1.12,2.24,2.63)
    cue.reach=idle*beat(phase,1,1.47,2.17,2.54)
    cue.balance=idle*beat(phase,.99,1.39,1.45,1.94)
    cue.answer=idle*beat(phase,2.36,2.86,3.24,3.76)
    cue.glance=idle*(.145*beat(phase,.04,.25,1.18,1.43)-.14*beat(phase,2.1,2.52,3.22,3.52))
    cue.lift=.069*shift-.12*dip
    cue.grin=.08+.89*idle*beat(phase,1.22,1.62,2.71,3.47)
    r.body.position.x=-.142*shift-.06*run*sin(step)
    r.body.position.y+=.083*cue.step-.054*shift-.022*dip
    r.body.rotation.z+=.036*shift+.08*run*sin(step)
    r.head.rotation.z+=.214*shift-.196*cue.answer-.092*run*sin(step-.69)
    r.head.rotation.y+=.91*cue.glance
    r.head.rotation.x+=.16*dip-.07*cue.step
  })
  return cue
}

/** A broad toe narrows into a rounded heel. The flat pad and the upper
 * share their edge so the colour break survives the coarser mesh. */
function littleFoot(r:Rig,s:number,cue:ReturnType<typeof skip>) {
  const x=s*.207, start=r.positions.length
  const leg=r.joint('leg.'+s,[x,.414,0],r.body.parent!)
  r.oval([x,.357,0],[.13,.18,.129],yolk,undefined,12)
  const knee=r.joint('knee.'+s,[x,.282,0],leg)
  r.oval([x,.235,0],[.122,.163,.12],wash(apricot,yolk,.113,.17),undefined,12)
  const foot=r.joint('boot.'+s,[x,.123,0],knee)
  const sections=[
    [0,0,0,.086],[0,.137,.198,.088],[.016,.167,.235,.094],
    [.048,.184,.263,.097],[.092,.192,.273,.096],[.151,.18,.256,.085],
    [.202,.148,.207,.051],[.251,.11,.124,.008],[.28,0,0,0],
  ]
  r.rings(sections.length-1,32,(v,_,a)=>{
    const [y,w,d,center]=sections[Math.round(v*(sections.length-1))]
    const z=center+d*cos(a)
    return [x+.135*s*z+w*sin(a)*(1+.18*cos(a)),y,z]
  },(_,y)=>y<.02?0xffe497:y<.06?0xe98322:0xffae28)
  r.coat(start,'shell')
  r.motion(({step,run,charge,air})=>{
    // On the support half of the stride cancel the ankle pitch and
    // compensate for the shortening of the swinging leg.
    const kick=s>0?cue.step:0
    const lift=Math.max(0,s*sin(step))*run
    const stride=.72*s*cos(step)*run
    const bend=.84*lift+.58*air+.63*charge+.28*kick
    const pitch=stride-.53*bend-(.26+s*.65)*air-1.4*kick
    const spread=s*(.28*air+.13*charge+.41*lift+.8*kick)
    leg.rotation.set(pitch,0,spread)
    knee.rotation.x=bend
    leg.position.x=x+.072*kick
    leg.position.y=.414-.291*(1-cos(stride))+.223*lift+kick*(.047+.24*(1-kick)**2)
    leg.position.z=.184*kick
    // Undo the knee and most of the splay, keeping the pad facing out.
    const push=(1.37+.82*s*cos(step))*lift*lift
    foot.rotation.set(-bend-stride+push,.77*kick,-.8*spread,'XZY')
  })
}

/** A single unpolished dark disc per eye. The narrow rim stays fixed
 * against the cheek as the gaze slides across it. */
function littleEyes(r:Rig,cue:Expression) {
  for(const s of sides){
    const x=s*.225, y=1.203, z=.385
    const lid=r.joint('blink.'+s,[x,y,z])
    lid.rotation.set(-.115,s*.51,0,'YXZ')
    const start=r.positions.length
    const rim=r.bind!(0,0)[0]
    const gaze=r.joint('gaze.'+s,[x,y,z],lid)
    const pupil=r.bind!(0,0)[0]
    // Move the rim's inside edge with the pupil to keep the disc round
    // even at the very end of a sideways glance.
    const lens=[[0,.043],[.07,.038],[.101,.025],[.104,.024],[.121,.004],[.12,-.036]]
    r.bind=(_,v)=>[pupil,rim,smooth(.6,.8,v)]
    r.rings(lens.length-1,24,(v,_,a)=>{
      const [radius,depth]=lens[Math.round(v*(lens.length-1))]
      return [x+radius*sin(a),y+radius*cos(a),z+depth]
    },(_,py,__,v)=>v<.6?ink:v>.8?yolk:py<y?0xc6ce4f:0x939e36)
    r.coat(start,'ink')
    r.motion(({t,action,charge})=>{
      const blink=smooth(.094,.018,abs(t%3.98-2.65))
      lid.scale.set(1,(1-.93*blink)*(1-.08*action-.13*charge),1-.54*blink)
      gaze.position.set(.109*cue.glance,.103*cue.lift,0)
    })
  }
  r.at(r.head)
}

export function littleArt():Actor {
  const r = new Rig('little',.422,.954)
  const cue=skip(r)
  for(const s of sides)littleFoot(r,s,cue)
  skin(r,[
    [.178,.008],[.203,.257,.245],[.319,.445,.392,.011],[.51,.532,.463,.03],
    [.681,.512,.451,.042],[.898,.434,.396,.034],[1.073,.432,.396,.048],
    [1.231,.427,.39,.054],[1.387,.369,.324,.04],[1.505,.238,.212,.019],
    [1.563,.112,.102,.009],[1.575,.006],
  ],.746,1.015,[.489,.417,.363])
  littleEyes(r,cue)
  lip(r,1.024,.442,.154,.016,cue)
  for (const s of sides) {
    r.at(r.head)
    const band = s<0?pool:coral
    const arm = r.joint('arm.'+s,[s*.387,.814,.031],r.body)
    const sleeve=r.positions.length
    r.oval([s*.387,.692,.031],[.129,.228,.124],wash(apricot,yolk,.46,.29),undefined,18)
    r.coat(sleeve,'shell')
    const cuff=r.positions.length
    r.oval([s*.387,.563,.031],[.13,.069,.127],band)
    r.coat(cuff,'cloth')
    r.prop(cuff)
    const hand = r.joint('hand.'+s,[s*.387,.506,.031],arm)
    const palm=r.positions.length
    r.oval([s*.387,.475,.031],[.117,.131,.091],yolk,undefined,16)
    r.oval([s*.466,.504,.094],[.06,.077,.054],yolk,[0,0,-s*.4])
    r.coat(palm,'shell')
    const tail = r.joint('ribbon.'+s,[0,.887,-.346],r.body)
    const ribbon=r.positions.length
    r.oval([s*.095,.707,-.425],[.089,.233,.04],band,[.19,0,s*.51],16)
    r.oval([s*.164,.57,-.486],[.055,.023,.021],ivory,[0,0,s*.51])
    r.coat(ribbon,'cloth')
    r.prop(ribbon)
    r.motion(({t,step,run,talk,charge,air,action,punch,glide})=>{
      const wave = .5+.5*sin(t*4.6-s*.89)
      const reach = action*(s*punch<0?.3:1)
      const hello=s<0?cue.reach:cue.answer
      const brace=s<0?.35*cue.step:.85*cue.step+.22*cue.balance
      const lift=.57+.16*wave+.36*talk+.56*air+.35*glide+1.54*hello+brace
      const swing=s*cos(step-.62)*run
      arm.rotation.set(-.28-1.06*swing-1.34*reach,-s*.29*hello,
        s*mix(lift,.89+.26*s*sin(step-.62)*run-.68*reach,clamp(run+reach+charge)))
      hand.rotation.z=s*(.1*wave+.28*talk+.36*hello*sin(t*10)-.28*swing)
      hand.scale.setScalar(1+.23*reach)
      tail.rotation.x = .13+.14*wave+.37*run+.39*air
      tail.rotation.z = .18*sin(t*4+s)+.16*run*cos(step)
    })
  }
  r.at(r.body)
  const pin=r.positions.length
  r.oval([0,.852,-.357],[.111,.087,.073],gold)
  r.coat(pin,'brass')
  r.prop(pin)
  return r.finish(.54)
}

const down = new T.Vector3(0,-1,0), forward = new T.Vector3(0,0,1)
const extend=new T.Quaternion().setFromUnitVectors(down,forward)
const elbow = new T.Vector3(.401,1.062,.622)

/** A curved palm with three padded knuckles. The bracing fingers curl a
 * little farther around the outside of the other elbow. */
function fist(r:Rig,x:number,y:number,z:number,s:number){
  const start=r.positions.length
  const shade=wash(0x774638,0x492b30,y-.17,.16)
  r.oval([x,y-.052,z],[.132,.129,.108],shade,undefined,16)
  for(let i=-1;i<=1;i++){
    const length=s>0?.115:.145
    r.oval([x+i*.071,y-length+.018*i*i,z+.024],
      [.061,.086,.089],shade,[-.23,0,i*.097],12)
  }
  r.oval([x-s*.093,y-.06,z+.074],[.062,.099,.06],shade,[-.57,0,-s*.46],12)
  r.coat(start,'leather')
}

/** The forearm is weighted from the hinge to a sliding wrist. This lets
 * the chin carry the fist through a head turn without stretching the cuff,
 * changing the hand socket scale or pulling the other elbow off its brace. */
function rivalArm(r:Rig,s:number) {
  const x=s*.71,y=1.436,z=.128
  const pivot=new T.Vector3(x,y,z)
  const bend=s>0?elbow:new T.Vector3(-.507,.943,.536)
  const hinge=y-bend.distanceTo(pivot), wrist=hinge-.644
  const arm=r.joint('arm.'+s,[x,y,z],r.body)
  const shoulder=r.positions.length
  r.lathe([
    [hinge-.144,.006,.006,z,x],[hinge-.095,.128,.12,z,x],
    [hinge+.025,.18,.178,z,x],[hinge+.218,.266,.271,z+.014,x+s*.055],
    [y-.25,.306,.297,z,x+s*.058],[y-.083,.349,.344,z-.054,x+s*.025],
    [y+.103,.343,.311,z-.074,x-s*.047],[y+.226,.225,.196,z-.071,x-s*.105],
    [y+.281,.004,.004,z-.064,x-s*.157],
  ],wash(0xe5901d,yolk,hinge,.44),24,2)
  r.coat(shoulder,'shell')
  const fore=r.joint('elbow.'+s,[x,hinge,z],arm)
  const base=r.bind!(0,0)[0]
  const slide=r.joint('wrist.'+s,[x,wrist,z],fore)
  const tip=r.bind!(0,0)[0]
  r.bind = h => [base,tip,clamp((hinge-h)/(hinge-wrist-.157))]
  const muscle=r.positions.length
  const bow=s>0?.043:0
  r.lathe([
    [wrist-.062,.047,.05,z,x],[wrist,.105,.113,z,x],
    [wrist+.164,.134,.143,z,x],[hinge-.216,.185,.184,z-bow,x],
    [hinge-.077,.184,.186,z-.4*bow,x],[hinge+.036,.155,.157,z,x],
    [hinge+.139,.006,.006,z,x],
  ],wash(apricot,yolk,wrist,.53),20,2)
  r.coat(muscle,'shell')
  r.at(slide)
  const cuff=r.positions.length
  r.lathe([
    [wrist+.016,.106,.111,z,x],[wrist+.033,.144,.151,z,x],
    [wrist+.126,.149,.155,z,x],[wrist+.157,.126,.133,z,x],
  ],midnight,16)
  r.coat(cuff,'leather')
  const edge=r.positions.length
  r.ring([x,wrist+.126,z],.147,.016,s>0?mint:gold,[PI/2,0,0],20)
  r.coat(edge,s>0?'enamel':'brass')
  r.prop(cuff)
  const hand=r.joint('hand.'+s,[x,wrist,z],fore)
  fist(r,x,wrist,z-.028,s)

  // Work in body coordinates so the root, the hips and all gear can
  // continue to move independently of the two points of contact.
  const upper=new T.Quaternion().setFromUnitVectors(down,bend.clone().sub(pivot).normalize())
  const rest=new T.Quaternion().setFromEuler(s>0?new T.Euler(-.495,0,PI+.36):new T.Euler(0,0,1.66))
  const direction=new T.Vector3(), target=new T.Quaternion(), angles=new T.Euler()
  const lower=new T.Quaternion(), grip=new T.Quaternion(), axis=new T.Vector3()
  const open=new T.Quaternion().setFromEuler(new T.Euler(-1,0,-s*1.14))
  r.motion(({run,step,air,action,punch,charge,talk,glide})=>{
    const reach=action*(s*punch<0?.38:1)
    const release=clamp(run+air+action+charge)
    const swing=run*s*.49*cos(step), lift=s*(.28+.55*air+.52*glide+.23*charge)
    target.setFromEuler(angles.set(swing-.24-1.31*reach,0,lift))
    arm.quaternion.copy(upper).slerp(target,release)

    if(s>0){
      direction.set(.158,1.522-neck-.03*talk,.514-.019*talk)
        .applyQuaternion(r.head.quaternion).add(r.head.position)
      direction.y+=hip
      grip.copy(r.head.quaternion).multiply(rest)
    }else{
      direction.copy(elbow).addScaledVector(down,.246)
      direction.x-=.133
      grip.copy(rest)
    }
    direction.sub(bend)
    slide.position.y=hand.position.y=-mix(direction.length(),hinge-wrist,release)
    // Sweep forward on release. The guard points nearly straight up,
    // so a shortest-arc blend from it can flip sides during a small nod.
    // Tuck the longer arm clear of the ground on a low charging stride.
    const tuck=run*(.16+.24*charge)
    target.setFromEuler(angles.set(swing-1.13-.74*reach-.19*charge-tuck,-s*.32,lift))
    axis.copy(down).applyQuaternion(target)
    direction.normalize().lerp(axis,release).addScaledVector(forward,2*release*(1-release))
    lower.setFromUnitVectors(forward,direction.normalize()).multiply(extend)
    fore.quaternion.copy(arm.quaternion).invert().multiply(lower)
    target.multiply(hand.quaternion.setFromEuler(angles.set(.16-.42*reach,s*.39,-s*.15)))
    grip.slerp(open,clamp(2*release)).slerp(target,clamp(2*release-1))
    hand.quaternion.copy(lower).invert().multiply(grip)
    hand.scale.setScalar(1+.15*reach)
  })
}

/** A small open watch set into the shoulder blades. Four brass markers
 * remain legible even when the finer minute track disappears at distance. */
function astrolabe(r:Rig) {
  const y=1.218,z=-.531
  const dial=r.joint('dial',[0,y,z],r.body)
  // Two fixed lugs carry the rotating bezel clear of the back.
  r.at(r.body)
  const mount=r.positions.length
  for(const s of sides){
    r.beam([s*.268,y+.215,-.245],[s*.32,y+.297,z],.068,midnight,.043,10)
  }
  r.beam([0,y,-.378],[0,y,z],.118,midnight,.075,14)
  r.coat(mount,'leather')
  r.prop(mount)
  r.at(dial)
  const start=r.positions.length
  r.ring([0,y,z],.544,.036,midnight,[0,0,0],48)
  r.oval([0,y,z+.039],[.126,.126,.13],midnight)
  r.coat(start,'enamel')
  const bezel=r.positions.length
  r.ring([0,y,z-.021],.519,.014,gold,[0,0,0],48)
  for(let i=0;i<12;i++){
    const a=i*PI/6,major=i%3===0
    r.oval([.52*sin(a),y+.52*cos(a),z-.027],major?[.035,.067,.031]:[.016,.028,.016],
      major?gold:ivory,[0,0,-a],8)
  }
  r.coat(bezel,'brass')
  for(const s of sides){
    const hand=r.joint('clock.'+s,[0,y,z],dial)
    const len=s>0?.418:.282, depth=z-.068+s*.025
    const pointer=r.positions.length
    r.oval([0,y+len*.39,depth],[.032,len*.63,.021],s>0?mint:gold,undefined,14)
    r.rock([0,y+len*.91,depth],[.048,.066,.027],s>0?mint:gold)
    r.coat(pointer,s>0?'enamel':'brass')
    r.motion(({t,action})=>{hand.rotation.z=s>0?t*.38+action*PI:1.2+t*.04})
  }
  r.at(dial)
  const jewel=r.positions.length
  r.oval([0,y,z-.113],[.063,.063,.035],mint)
  r.coat(jewel,'glass')
  // The spindle and both hands share the dial pivot. Leave daylight
  // above the bezel for the neck, and both shoulder blades on view.
  for(let i=start;i<r.positions.length;i+=3){
    r.positions[i]*=.808
    r.positions[i+1]=y+(r.positions[i+1]-y)*.808
  }
  r.prop(start)
  r.motion(({t,charge,action})=>{dial.rotation.z=.041*sin(t)-PI*.5*action+.42*charge})
}

/** Splay the knees and flatten the web against the ground. Equal leg
 * segments let the hips sink into the verdict without sliding either pad. */
function plantedLeg(r:Rig,s:number,cue:{commit:number}){
  const x=s*.235,start=r.positions.length
  const leg=r.joint('leg.'+s,[x,.648,0],r.body.parent!)
  const thigh=r.bind!(0,0)[0]
  const knee=r.joint('knee.'+s,[x,.388,0],leg)
  const calf=r.bind!(0,0)[0]
  r.bind=y=>[thigh,calf,smooth(.46,.316,y)]
  r.lathe([
    [.086,.01,.01,0,x],[.153,.109,.118,0,x],[.263,.124,.145,-.018,x+.024*s],
    [.371,.141,.154,.024,x+.046*s],[.475,.153,.158,.016,x+.038*s],
    [.573,.139,.133,0,x],[.673,.01,.01,0,x-.038*s],
  ],wash(0xb5592a,apricot,.126,.25),16)
  const foot=r.joint('boot.'+s,[x,.128,0],knee)
  const pad=r.positions.length
  r.lathe([
    [0,.01,.01,.08,x],[.009,.147,.206,.087,x],[.046,.175,.241,.092,x],
    [.089,.164,.22,.074,x],[.143,.11,.133,0,x],[.176,.01,.01,0,x],
  ],wash(0x6d3530,0xb5592a,0,.139),24)
  for(let i=pad;i<r.positions.length;i+=3){
    const spread=smooth(.09,.284,r.positions[i+2])
    const offset=r.positions[i]-x
    r.positions[i]+=.19*offset*spread
    r.positions[i+2]+=.024*spread*cos(46*offset)
  }
  r.coat(start,'shell')
  r.motion(({step,run,air,charge})=>{
    const stride=-s*.73*run*cos(step)-air*(.21+s*.62)
    const lift=Math.max(0,s*sin(step))*run
    const bend=.17+.35*cue.commit+.49*lift*(1-charge)+.39*air+.54*charge
    leg.rotation.set(stride-bend,0,s*.093*air)
    knee.rotation.x=2*bend
    foot.rotation.set(-stride-bend+.19*lift+.26*air,s*.31,0)
    leg.position.y=.128+.52*cos(bend)*cos(stride)+.169*lift+.148*air
  })
}

/** The eyes find the mark, the chin follows, then nothing moves until the
 * shoulders have reached a decision. The summit cue drives the same beats. */
function deliberate(r:Rig) {
  const cue={glance:0,lift:0,grin:0,commit:0}
  r.motion(({t,run,air,climb,action,charge,glance})=>{
    const still=climb===undefined?1-clamp(run+air+action+charge):0
    const phase=(t+2.65)%4.8
    // A directed look already has a target. Settle before the summit
    // cue even if the free idle was halfway through a turn.
    const sway=.07*sin(.86*t)
    const look=r.head.rotation.y-sway
    const idle=still*(1-smooth(.03,.18,abs(look)+abs(glance)))
    const release=smooth(2.45,3.1,phase)
    const dart=(smooth(.12,.21,phase)-smooth(2.13,2.26,phase))*idle+smooth(0,.16,glance)
    const tip=(smooth(.31,.56,phase)-release)*idle+smooth(.18,.47,glance)
    const commit=(smooth(1.41,1.67,phase)-release)*idle+still*smooth(.73,1,glance)
    cue.commit=commit
    cue.glance=-.013*dart+.008*commit
    cue.lift=-.008*dart+.003*action
    // Cancel the free sway on the hold while retaining look, stance and speech.
    r.body.position.y-=.016*sin(2.68*t)*still+.065*commit
    r.body.rotation.z-=.029*sin(1.7*t)*still
    r.body.rotation.y-=.254*commit
    r.body.rotation.x+=.156*commit
    r.head.rotation.x+=.168*tip-.09*commit+.043*charge-.04*sin(2.68*t)*still
    r.head.rotation.y-=.182*tip-.122*commit+sway*still
    r.head.rotation.z-=.045*sin(2*t)*still
  })
  return cue
}

/** Flat upper lids cut across the pupil. A sliver of olive shows along
 * the lower edge when the eyes move, with no painted catchlights. */
function stare(r:Rig,cue:Expression) {
  for(const s of sides){
    const x=s*.133,y=1.933,z=.391
    const lid=r.joint('blink.'+s,[x,y,z])
    const start=r.positions.length
    r.oval([x,y,z],[.076,.054,.029],0x66702c,undefined,16)
    const pupil=r.joint('gaze.'+s,[x,y,z+.018],lid)
    r.oval([x,y,z+.018],[.064,.05,.024],0x1b1420,undefined,16)
    for(let i=start+1;i<r.positions.length;i+=3){
      if(r.positions[i]>y)r.positions[i]=y+(r.positions[i]-y)*.33
    }
    r.coat(start,'ink')
    r.motion(({t,action,charge})=>{
      const blink=smooth(.103,.018,abs(t%4.8-1.05))
      lid.rotation.set(-.23,s*.55,s*.057,'YXZ')
      lid.scale.set(1,(1-.91*blink)*(1-.21*action-.18*charge),1-.43*blink)
      pupil.position.set(cue.glance,cue.lift,-.04*blink+.018)
    })
  }
  r.at(r.head)
}

export function sigmaArt():Actor {
  const r=new Rig('sigma',hip,neck)
  const cue=deliberate(r)
  for(const s of sides)plantedLeg(r,s,cue)

  const torso=skin(r,[
    [.356,.008],[.41,.295,.268],[.535,.394,.344],[.684,.389,.344,.013],
    [.859,.43,.366,.024],[1.003,.527,.386,.026],[1.138,.653,.411,.021],
    [1.275,.761,.441,.016],[1.403,.835,.448,-.004],[1.5,.803,.416,-.014],
    [1.584,.66,.382,.01],[1.676,.438,.354,.065],[1.766,.297,.307,.149],
    [1.899,.255,.275,.166],[2.027,.239,.25,.139],[2.121,.178,.199,.11],
    [2.175,.093,.117,.093],[2.19,.006,.006,.084],
  ],1.465,1.667,[.867,.372,.387])
  // Carve the sternum and sweep both sides up into the deltoids. Keep
  // the spine and shoulder blades part of the same turning surface.
  for(let i=torso;i<r.positions.length;i+=3){
    const x=abs(r.positions[i]),y=r.positions[i+1],z=r.positions[i+2]
    const slope=y-.17*x
    const width=smooth(0,.17,x)*smooth(.788,.3,x)
    const front=smooth(1.024,1.192,slope)*smooth(1.539,1.276,slope)
    const back=smooth(.82,1.163,slope)*smooth(1.588,1.328,slope)
    r.positions[i+2]+=width*(.14*front*smooth(.09,.35,z)-.095*back*smooth(-.09,-.32,z))
  }
  stare(r,cue)
  lip(r,1.794,.456,.09,-.023,cue)
  for(const s of sides)rivalArm(r,s)
  r.at(r.body)
  const belt=r.positions.length
  r.oval([0,.617,.007],[.421,.115,.371],midnight,[0,0,.102],20)
  r.oval([0,.65,.007],[.427,.053,.375],pool,[0,0,.102],20)
  r.coat(belt,'leather')
  const buckle=r.positions.length
  r.rock([0,.623,.382],[.098,.112,.052],gold)
  r.coat(buckle,'brass')
  const gem=r.positions.length
  r.rock([0,.623,.421],[.049,.068,.027],mint)
  r.coat(gem,'enamel')
  r.prop(belt)
  astrolabe(r)
  return r.finish(.54)
}
