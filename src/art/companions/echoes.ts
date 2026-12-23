import * as T from 'three'
import { clamp, mix, smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import { rivalGrip,rivalSize,weaponEnd } from '../gear/impact.ts'
import { footing } from './footing.ts'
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
    const u = 2*v-1, radius = (bend<0?.008:.015)*(1-.94*u*u)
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
const elbow=new T.Vector3(-.401,1.062,.763), brace=new T.Vector3(.507,.943,.536)

/** The pointing finger folds around the elbow in the thinking pose.
 * A second hinge opens the fingertip once the palm is in the air. */
function waitFinger(r:Rig,hand:T.Bone,origin:T.Vector3,undo:T.Quaternion){
  const local=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyQuaternion(undo).add(origin)
  const a=local(-.113,.008,.064),b=local(-.213,.091,.073),c=local(-.263,.027,.003)
  const first=r.joint('index',[a.x,a.y,a.z],hand)
  const base=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),down)
  const tip=base.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(c.clone().sub(b).normalize(),down))
  r.beam(a.toArray(),b.toArray(),.051,0x624929,.049,10)
  r.oval(b.toArray(),[.051,.051,.051],0x654d31)
  const fold=r.joint('fingertip',b.toArray(),first)
  r.beam(b.toArray(),c.toArray(),.048,0x674d30,.043,10)
  r.oval(c.toArray(),[.044,.045,.044],0x74583a)
  r.motion(({halt})=>{
    first.quaternion.identity().slerp(base,smooth(.11,.73,halt))
    fold.quaternion.identity().slerp(tip,smooth(.48,.92,halt))
  })
}

/** Sculpt the two soft mittens in the held pose, then undo the wrist
 * turn once at bind time. The same web and thumb fold into the punch. */
function fist(r:Rig,hand:T.Bone,x:number,y:number,z:number,chin:boolean,rest:T.Quaternion){
  const start=r.positions.length
  const shade=wash(0x473c25,0x916426,-.15,.176)
  const pad=(p:Point,size:Point,tilt:number,roll=0,sides=12)=>{
    r.oval(p,size,(u,h)=>shade(0,chin?-h:u),[roll,0,tilt],sides)
  }
  if(chin){
    // The index rests across the chin. Nest two shorter fingers into
    // the web and leave the thumb standing beside the cheek.
    pad([.001,.06,-.003],[.114,.115,.075],-.26,0,16)
    pad([.077,.149,-.095],[.114,.054,.079],.09,0,18)
    pad([.077,.091,-.05],[.098,.056,.085],.03)
    pad([.066,.042,-.03],[.08,.05,.072],-.11)
    pad([-.096,.107,-.057],[.051,.118,.055],.4,-.38)
  }else{
    // The heel bears the weight. Roll the near thumb up the outside
    // of the hinge, with the fingers cupped round the far edge.
    pad([-.087,0,0],[.143,.097,.117],-.06,0,16)
    for(let i=-1;i<=0;i++){
      pad([-.19+.011*i*i,.043,.063*i],[.097,.052,.054],-.65)
    }
    pad([-.082,.07,.111],[.054,.114,.056],.44,.52)
  }
  const undo=rest.clone().invert(),offset=new T.Vector3(x,y,z)
  const v=new T.Vector3()
  for(let i=start;i<r.positions.length;i+=3){
    v.fromArray(r.positions,i).applyQuaternion(undo).add(offset).toArray(r.positions,i)
  }
  if(!chin)waitFinger(r,hand,offset,undo)
  r.coat(start,'leather')
}

/** The forearm is weighted from the hinge to a sliding wrist. This lets
 * the chin carry the fist through a head turn without stretching the cuff,
 * changing the hand socket scale or pulling the other elbow off its brace. */
function rivalArm(r:Rig,s:number) {
  const x=s*.71,y=1.436,z=.128
  const pivot=new T.Vector3(x,y,z)
  const chin=s<0
  const bend=chin?elbow:brace
  // Unfold to the original attack sockets regardless of where the elbow rests.
  const span=chin?.6714:.6924
  const hinge=y-span, wrist=hinge-.644
  const arm=r.joint('arm.'+s,[x,y,z],r.body)
  const top=r.bind!(0,0)[0]
  const arc=r.joint('bend.'+s,[x,hinge,z],arm)
  const mid=r.bind!(0,0)[0]
  const fore=r.joint('elbow.'+s,[x,hinge,z],arm)
  const slide=r.joint('wrist.'+s,[x,wrist,z],fore)
  const tip=r.bind!(0,0)[0]
  const hand=r.joint('hand.'+s,[x,wrist,z],fore)
  const palm=r.bind!(0,0)[0]

  // Keep a round outside to the folded arm. The hinge turns halfway
  // between the two bones so the skin keeps its volume on the hold.
  const muscle=r.positions.length
  const bow=chin?.012:.026
  r.bind=h=>{
    const d=h-hinge
    // Ease the knuckle turn back into the wrist. The far edge of
    // the webbing shares the palm even under the widest head turn.
    if(h<wrist+.043)return [tip,palm,smooth(wrist+.043,wrist-.058,h)]
    if(d>=0)return [top,mid,clamp(1-d/.29)]
    return [mid,tip,clamp(-d/(hinge-wrist-.137))]
  }
  const wristShade=wash(0x765732,yolk,wrist+.002,.172)
  const elbowShade=wash(0xe99724,yolk,0,.32)
  r.lathe([
    [wrist-.065,.068,.07,z,x],[wrist,.108,.109,z,x],
    [wrist+.153,.119,.125,z,x],[hinge-.34,.163,.163,z-bow*.72,x-s*.009],
    [hinge-.205,.177,.181,z-bow,x-s*.003],
    [hinge-.098,.175,.177,z-bow*.48,x+s*.007],
    [hinge,.173,.175,z,x],[hinge+.094,.168,.167,z,x+s*.021],
    [hinge+.208,.208,.219,z+.013,x+s*.052],
    [hinge+.299,.225,.232,z+.03,x+s*.064],
    [y-.25,.239,.223,z-.016,x+s*.078],
    [y-.119,.294,.285,z-.05,x+s*.066],
    [y+.021,.322,.314,z-.045,x+s*.051],
    [y+.172,.253,.243,z-.033,x-s*.024],
    [y+.254,.006,.006,z-.03,x-s*.094],
  ],(_,h)=>h<hinge-.32?wristShade(0,h):elbowShade(0,abs(h-hinge)),20,3)
  // The forearm turns from thumb to elbow. The raised ridge winds with
  // it so the crook still reads as a fold when the arm straightens.
  for(let i=muscle;i<r.positions.length;i+=3){
    const u=s*(r.positions[i]-x),v=r.positions[i+1]-hinge,w=r.positions[i+2]-z
    const a=Math.atan2(w,u)
    const tendon=smooth(-.59,-.33,v)*smooth(-.056,-.21,v)
    const roll=cos(4*a+4.1*v)
    const hollow=smooth(.063,.013,abs(v-.416-.05*cos(a)))
    const bicep=smooth(.06,.202,v)*smooth(.438,.254,v)*smooth(-.144,.177,w)
    const ridge=.012*tendon*roll-.008*hollow+.012*bicep
    r.positions[i]+=s*ridge*cos(a)
    r.positions[i+2]+=ridge*sin(a)
    const shade=.083*hollow+.065*tendon*(1-roll)
    r.colors[i]*=1-.64*shade
    r.colors[i+1]*=1-1.32*shade
    r.colors[i+2]*=1-1.49*shade
  }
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
  r.at(hand)
  const rest=new T.Quaternion().setFromEuler(chin?new T.Euler(-.33,0,PI-.3):new T.Euler(0,.08,-1.43))
  fist(r,hand,x,wrist,z,chin,rest)

  // Work in body coordinates so the root, the hips and all gear can
  // continue to move independently of the two points of contact.
  const upper=new T.Quaternion().setFromUnitVectors(down,bend.clone().sub(pivot).normalize())
  const folded=bend.distanceTo(pivot)
  const direction=new T.Vector3(), target=new T.Quaternion(), angles=new T.Euler()
  const lower=new T.Quaternion(), grip=new T.Quaternion(), axis=new T.Vector3()
  const open=new T.Quaternion().setFromEuler(new T.Euler(-1,0,-s*1.14))
  // At short range bend the elbow. Beyond the ordinary span both
  // segments lengthen, with a little more give below the elbow.
  const pole=new T.Vector3()
  const waitUpper=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(.333,-.264,.528).normalize())
  const waitFore=new T.Vector3(-.079,.934,.183).normalize()
  const waitPalm=new T.Quaternion().setFromEuler(new T.Euler(.11,.31,PI-.083,'YXZ'))
  const knuckle=(chin?new T.Vector3(.076,.139,-.078):new T.Vector3(-.173,.046,0))
    .applyQuaternion(rest.clone().invert()).normalize()
  r.motion(({run,step,air,action,punch,charge,talk,glide,punchAt,weapon,halt})=>{
    const reach=action*(s*punch<0?punchAt?.09:.38:1)
    const release=clamp(run+air+action+charge)*(1-halt)
    const swing=run*s*.49*cos(step), lift=s*(.28+.55*air+.52*glide+.23*charge)
    target.setFromEuler(angles.set(swing-.24-1.31*reach-.31*charge,0,lift))
    arm.quaternion.copy(upper).slerp(target,release)

    fore.position.y=-mix(folded,span,release)
    if(chin){
      direction.set(-.165,1.561-neck-.018*talk,.564-.028*talk)
        .applyQuaternion(r.head.quaternion).add(r.head.position)
      direction.y+=hip
      grip.copy(r.head.quaternion).multiply(rest)
    }else{
      direction.copy(elbow).addScaledVector(down,.217)
      direction.x+=.125
      grip.copy(rest)
    }
    // Turn the wrist out so the cuff clears his chest. Keep the knuckle
    // against the chin until the hand starts to leave the guard.
    const liftOut=chin?.057*(1-release):0
    direction.z+=liftOut
    direction.sub(bend)
    slide.position.y=hand.position.y=-mix(direction.length(),hinge-wrist,release)
    // Sweep forward on release. The guard points nearly straight up,
    // so a shortest-arc blend from it can flip sides during a small nod.
    // Tuck the longer arm clear of the ground on a low charging stride.
    const tuck=run*(.677-.263*charge)+.48*charge*(1-charge)
    target.setFromEuler(angles.set(swing-1.13-.74*reach-.86*charge-tuck,-s*.32,lift))
    axis.copy(down).applyQuaternion(target)
    direction.normalize().lerp(axis,release).addScaledVector(forward,2*release*(1-release))
    if(halt&&!chin){
      arm.quaternion.slerp(waitUpper,halt)
      fore.position.y=mix(fore.position.y,-span,halt)
      slide.position.y=hand.position.y=mix(slide.position.y,-.695,halt)
      direction.lerp(waitFore,halt).addScaledVector(forward,2.4*halt*(1-halt))
    }
    lower.setFromUnitVectors(forward,direction.normalize()).multiply(extend)
    target.multiply(hand.quaternion.setFromEuler(angles.set(.16-.42*reach,s*.39,-s*.15)))
    grip.slerp(open,clamp(2*release)).slerp(target,clamp(2*release-1))
    if(halt&&!chin)grip.slerp(waitPalm,halt)
    if(punchAt&&punch*s>0){
      const hit=smooth(.02,.985,abs(punch))
      axis.copy(punchAt)
      r.body.worldToLocal(axis).sub(arm.position)
      const tip=chin?weaponEnd(weapon)?.tip:undefined
      if(tip){
        // The weapon completes the reach. At close range bring it in
        // from the outside, with a bent elbow and a clear path past the face.
        const length=tip.length()*rivalSize*(1+.16*reach)
        const distance=Math.max(.01,axis.length())
        const armSpan=Math.max(1.118,distance-length+.11,length-distance+.075)
        const forward=(armSpan*armSpan+distance*distance-length*length)/(2*distance)
        axis.normalize()
        pole.set(-1,.328,.29)
        pole.addScaledVector(axis,-pole.dot(axis)).normalize()
        axis.multiplyScalar(forward).addScaledVector(pole,Math.sqrt(Math.max(0,armSpan*armSpan-forward*forward)))
        target.setFromUnitVectors(knuckle,direction.copy(axis).normalize())
        axis.addScaledVector(direction.set(...rivalGrip).applyQuaternion(target),-1-.15*reach)
      }
      const d=clamp(axis.length()-(tip?0:.185),.23,5.3)
      axis.normalize()
      const extra=Math.max(0,d+.022-span-(hinge-wrist))
      const a=span+.347*extra,b=hinge-wrist+.653*extra
      const along=(a*a-b*b+d*d)/(2*d)
      pole.set(s*.82,-1,-.17)
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      pole.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,along)
      direction.copy(axis).multiplyScalar(d).sub(pole).normalize()
      arm.quaternion.slerp(target.setFromUnitVectors(down,pole.normalize()),hit)
      lower.slerp(target.setFromUnitVectors(down,direction),hit)
      grip.slerp(target.setFromUnitVectors(knuckle,axis),hit)
      fore.position.y=mix(fore.position.y,-a,hit)
      slide.position.y=hand.position.y=mix(slide.position.y,-b,hit)
    }
    fore.quaternion.copy(arm.quaternion).invert().multiply(lower)
    arc.position.y=fore.position.y
    arc.quaternion.identity().slerp(fore.quaternion,.5)
    hand.quaternion.copy(lower).invert()
    if(chin){
      hand.position.set(0,0,-liftOut).applyQuaternion(hand.quaternion)
      hand.position.y+=slide.position.y
    }
    hand.quaternion.multiply(grip)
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
    // Pick one revolution for the gesture, even if a hand crosses six.
    let noon:number|undefined
    r.motion(({t,action,halt})=>{
      const angle=s>0?t*.38+action*PI:1.2+t*.04
      if(!halt)noon=undefined
      else noon??=2*PI*Math.round(angle/(2*PI))
      hand.rotation.z=mix(angle,noon??angle,halt)
    })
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
  r.motion(({t,charge,action,halt})=>{dial.rotation.z=(.041*sin(t)-PI*.5*action+.42*charge)*(1-halt)})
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
  // The rig caps its gait at 5.8 m/s. Keep the same beat as the arms,
  // and measure travel at a sprint. Average across fixed physics ticks.
  const root=r.body.parent!.parent!
  let prevX=0,prevZ=0,prevT=0,travel=0
  r.motion(({t,step,run,air,charge})=>{
    const {x,z}=root.position,dt=t-prevT
    const speed=dt>0?Math.hypot(x-prevX,z-prevZ)/dt:0
    prevX=x;prevZ=z;prevT=t
    travel=mix(travel,Math.min(speed,16),1-Math.exp(-10*dt))
    // At mid-stance the opposite arm comes through. Shorten contact
    // at speed so the web can clear the floor before the leg runs out.
    const phase=Math.atan2(-s*cos(step),s*sin(step))
    const cadence=(5+9*run)*clamp(run*6,.25,1)
    const pace=run*clamp(travel,5.8,7.08)/(cadence*root.scale.x)
    const half=Math.min(1.71,(.303-.071*charge)/Math.max(.001,pace))
    const swing=Math.max(0,abs(phase)-half)
    const u=swing/(PI-half)
    const lift=.11*clamp(run*14)*smooth(half-.29,half,abs(phase))+.89*run*smooth(0,1,u)
    const bend=.17+.35*cue.commit+.49*lift*(1-charge)+.39*air+.54*charge
    // Carry the pad past toe-off, then fold the knee for the return.
    const arc=half*cos(u*PI/2)+swing*clamp(1-swing/.51)**2
    const padZ=-Math.sign(phase)*pace*(swing?arc:abs(phase))
    const stride=-Math.asin(clamp(padZ/(.52*cos(bend)),-.88,.88))-air*(.21+s*.62)
    leg.rotation.set(stride-bend,0,s*.093*air)
    knee.rotation.x=2*bend
    foot.rotation.set(-stride-bend+.19*lift+.26*air,s*.31,0)
    leg.position.y=.128+.52*cos(bend)*cos(stride)+.169*lift+.148*air
  })
  return foot
}

/** The eyes find the mark, the chin follows, then nothing moves until the
 * shoulders have reached a decision. The summit cue drives the same beats. */
function deliberate(r:Rig) {
  const cue={glance:0,lift:0,grin:0,commit:0}
  r.motion(({t,run,air,climb,action,charge,glance,halt})=>{
    const still=climb===undefined?1-clamp(run+air+action+charge):0
    const phase=(t+2.65)%4.8
    // A directed look already has a target. Settle before the summit
    // cue even if the free idle was halfway through a turn.
    const sway=.07*sin(.86*t)
    const look=r.head.rotation.y-sway
    const idle=still*(1-smooth(.03,.18,abs(look)+abs(glance)))*(1-halt)
    const release=smooth(2.45,3.1,phase)
    const dart=(smooth(.12,.21,phase)-smooth(2.13,2.26,phase))*idle+smooth(0,.16,glance)
    const tip=(smooth(.31,.56,phase)-release)*idle+smooth(.18,.47,glance)
    const commit=(smooth(1.41,1.67,phase)-release)*idle+still*smooth(.73,1,glance)
    cue.commit=commit
    cue.glance=-.013*dart+.008*commit+.014*halt
    cue.lift=-.008*dart+.003*action+.008*halt
    // Cancel the free sway on the hold while retaining look, stance and speech.
    r.body.position.y-=.016*sin(2.68*t)*still+.065*commit
    r.body.rotation.z-=.029*sin(1.7*t)*still
    r.body.rotation.y-=.254*commit
    r.body.rotation.x+=.156*commit
    r.head.rotation.x+=.168*tip-.09*commit+.043*charge-.04*sin(2.68*t)*still
    r.head.rotation.y-=.182*tip-.122*commit+sway*still
    // Lean on one hand. Let both eyes tilt together until the turn.
    r.head.rotation.z+=(.164-.045*sin(2*t))*still-.061*commit
    r.head.rotation.x+=.057*still-.036*commit
    r.head.position.z=.075*still
  })
  return cue
}

/** The rival has the same wide-eyed stare as the frog on the hill. Roll
 * the iris with the eye, so it still hugs the cornea in profile. Keeping
 * them on one skin also prevents a floating pupil at the coarser LOD. */
function stare(r:Rig,cue:Expression) {
  const radius=.076,y=1.962,z=.391,half=.154,eyes=r.positions.length
  for(const s of sides){
    const x=s*half
    const lid=r.joint('blink.'+s,[x,y,z])
    const globe=r.joint('gaze.'+s,[x,y,z],lid)
    // Latitude runs around the gaze axis. Both meshes keep the iris
    // edge on one ring even when the sphere has only twelve sides.
    r.rings(12,24,(v,_,a)=>{
      const p=PI*v,d=radius*sin(p)
      return [x+d*cos(a),y+d*sin(a),z-radius*cos(p)]
    },wash(0x489350,0xa7da71,y-radius,radius*2))
    r.motion(({t,action,charge})=>{
      const blink=smooth(.091,.013,abs(t%4.8-1.05))
      lid.rotation.set(-.05,s*.411,0,'YXZ')
      lid.scale.set(1,(1-.938*blink)*(1-.054*action-.034*charge),.664-.343*blink)
      globe.rotation.set(-cue.lift*13+.006,cue.glance*10-s*.235,0,'YXZ')
    })
  }
  r.motif(eyes,0x060e0a,(_x,_y,d)=>(z-d)/radius+.837)
  r.coat(eyes,'ink')
  r.at(r.head)
}

function rivalBody(r:Rig){
  r.at(r.body)
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  r.bind=y=>[body,head,smooth(1.465,1.667,y)]
  const start=r.positions.length

  // Let the throat sweep back to the shoulders. The face projects beyond
  // the breastbone, with space between the jaw, thumb and collar.
  r.lathe([
    [.35,.009],[.419,.287,.268],[.54,.38,.342],[.694,.392,.354,.012],
    [.83,.404,.36,.022],[.986,.48,.372,.024],[1.105,.601,.395,.013],
    [1.238,.709,.424,.012],[1.357,.785,.436,-.004],[1.457,.76,.384,-.012],
    [1.561,.577,.342,.004],[1.655,.414,.294,.04],[1.71,.347,.302,.112],
    [1.794,.289,.306,.15],[1.89,.27,.297,.163],[1.975,.266,.283,.168],
    [2.074,.238,.245,.148],[2.155,.178,.192,.124],[2.204,.09,.107,.114],[2.217,.004,.005,.11],
  ],yolk,40,3)
  const gold=new T.Color(0xffc633),light=new T.Color(0xffe4a0),shadow=new T.Color(0xe99824)
  const color=new T.Color()
  for(let i=start;i<r.positions.length;i+=3){
    const x=abs(r.positions[i]),y=r.positions[i+1],z=r.positions[i+2]
    const front=smooth(.037,.312,z)
    const back=smooth(-.051,-.308,z)
    const ridge=(d:number,w:number)=>smooth(w,0,abs(d))
    const cleft=ridge(x,.115)
    const pec=Math.hypot((x-.302)/.317,(y-1.351-.168*x)/.231)
    const crest=smooth(1.09,.188,pec)
    const sternum=smooth(1.083,1.247,y)*smooth(1.629,1.471,y)
    const breast=ridge(pec-1.006,.284)*smooth(1.531,1.217,y)
    const belly=smooth(.67,.772,y)*smooth(1.234,1.082,y)*smooth(.342,.215,x)
    const arc=cos((y-.922)*37.12-x*1.17)
    const dimple=belly*(1-.58*cleft)*arc
    const shelf=smooth(1.425,1.611,y)*smooth(1.897,1.685,y)
    const tendons=ridge((1.871-y)*.749+.131-x,.075)*shelf
    const under=smooth(1.661,1.61,y)*smooth(1.515,1.609,y)*smooth(.35,.185,x)
    const throat=ridge(y-1.646-.18*x,.039)*smooth(.36,.205,x)
    const brow=smooth(.126,.034,Math.hypot(x-.151,y-1.963))
    const cheek=smooth(.105,.028,Math.hypot(x-.173,y-1.858))
    // Separate the collar and the front of the shoulder with the
    // same soft groove that breaks up the profile in side light.
    const collar=ridge(y-1.49-.17*x,.048)*smooth(.085,.182,x)*smooth(.534,.342,x)
    const socket=ridge(x+.313*(1.4-y)-.554,.102)*smooth(1.103,1.356,y)*smooth(1.559,1.47,y)
    const shoulderBlade=smooth(.764,1.362,y)*smooth(1.753,1.485,y)
    const wing=smooth(.987,.26,Math.hypot((x-.355)/.43,(y-1.323+.222*x)/.39))
    r.positions[i+2]+=front*(.113*crest-.033*breast-.064*sternum*cleft+
      .055*tendons+.021*cheek-.011*brow-.032*under-.061*socket-.021*collar+.039*dimple-.026*belly*cleft)
      -back*(.058*wing+.018*shoulderBlade*(1-1.94*cleft))
    // A single cream patch follows the round belly, as on his brother.
    const chestEdge=(y-.858)/.415
    const bib=smooth(1.084,.916,Math.hypot(x*(1+.144*chestEdge)/.319,chestEdge))*front
    color.copy(shadow).lerp(gold,smooth(.646,1.46,y)).lerp(light,bib)
    const groove=front*(.183*brow+.31*under+.225*throat+.139*cleft*(sternum+.75*belly)
      +.22*breast+.125*socket+.106*collar+.113*(belly-dimple)+.075*shelf*(1-tendons))
    const spine=.159*back*cleft*shoulderBlade
    color.r*=1-.62*(groove+spine)
    color.g*=1-1.13*(groove+spine)
    color.b*=1-1.35*(groove+spine)
    color.toArray(r.colors,i)
  }
  r.coat(start,'shell')
  r.at(r.head)
}

export function sigmaArt():Actor {
  const r=new Rig('sigma',hip,neck)
  const cue=deliberate(r)
  const feet=sides.map(s=>plantedLeg(r,s,cue))
  rivalBody(r)
  stare(r,cue)
  lip(r,1.798,.461,.111,-.012,cue)
  for(const s of sides)rivalArm(r,s)
  r.at(r.body)
  const belt=r.positions.length
  // Both trims follow the same cylinder, even at half resolution.
  // An ellipsoid here sinks through the belly at the broadest point.
  r.lathe([
    [.539,.375,.335,.01],[.553,.421,.38,.01],[.579,.427,.386,.01],
    [.641,.431,.393,.01],[.654,.433,.394,.01],[.69,.429,.393,.01],
    [.703,.426,.389,.01],[.716,.377,.339,.01],
  ],(_,y)=>y<.642||y>.697?midnight:pool,32,1)
  for(let i=belt;i<r.positions.length;i+=3)r.positions[i+1]+=.102*r.positions[i]
  r.coat(belt,'leather')
  const buckle=r.positions.length
  r.rock([0,.623,.407],[.098,.112,.052],gold)
  r.coat(buckle,'brass')
  const gem=r.positions.length
  r.rock([0,.623,.446],[.049,.068,.027],mint)
  r.coat(gem,'enamel')
  r.prop(belt)
  astrolabe(r)
  const actor=r.finish(.54)
  actor.conform=footing(actor.root,feet)
  return actor
}
