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

// The bird trails its legs behind the breast after lift-off.
function trailFeet(r:Rig) {
  for(const s of sides) {
    const leg=r.body.parent!.getObjectByName('leg.'+s)!
    const knee=leg.getObjectByName('knee.'+s)!
    const foot=knee.getObjectByName('boot.'+s)!
    r.motion(({glide,air,climb})=>{
      const tuck=climb===undefined?max(glide,air*.41):0
      leg.rotation.x+=(.73-leg.rotation.x)*tuck
      knee.rotation.x+=(.94-knee.rotation.x)*tuck
      foot.rotation.x+=(1.39-foot.rotation.x)*tuck
      foot.rotation.y=s*(.12-.29*tuck)
    })
  }
}

const yolk=0xffcf28, honey=0xf6a017

function breast(r:Rig) {
  const body=r.bind!(0,0)[0]
  r.at(r.head)
  const head=r.bind!(0,0)[0]
  const hackles=r.joint('hackles',[0,1.278,.38],r.body)
  const down=r.bind!(0,0)[0]
  // Breathe through the breast itself. Fade out the puff before the
  // neck turns so there is no collar between the belly and the face.
  r.bind=y=>y>1.12?[body,head,smooth(1.12,1.49,y)]:
    [body,down,smooth(.34,.78,y)*smooth(1.12,.82,y)]
  r.lathe([
    [.161,.002,.002,-.043],[.194,.254,.273,-.041],[.281,.444,.472,-.037],
    [.424,.585,.612,-.024],[.601,.666,.698,-.008],[.79,.685,.721,.007],
    [.974,.658,.684,.023],[1.152,.59,.614,.046],[1.318,.508,.523,.086],
    [1.49,.45,.459,.125],[1.634,.432,.441,.14],[1.757,.411,.421,.14],
    [1.875,.353,.36,.13],[1.968,.252,.26,.118],[2.029,.123,.131,.109],
    [2.043,.002,.002,.105],
  ],wash(0xffb420,0xffdb39,.19,1.47),32)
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

function wings(r:Rig,s:number,cue:Strut) {
  const wing=r.joint('wing.'+s,[s*.365,1.133,0],r.body)
  // A rounded leading edge surrounds the grip. Unfold three long
  // primaries from under the paddle for flight and for strikes.
  r.oval([s*.616,.828,.008],[.188,.426,.372],wash(honey,yolk,.46,.62),[.44,0,s*.29],20)
  const wrist=r.joint('primaries.'+s,[s*.556,.942,0],wing)
  for(let i=0;i<3;i++) {
    plume(r,[s*.565,1.065,.166-i*.153],[s*.704,.602,.236-i*.249],
      [s*(.7-.026*i),.141+i*.086,.125-i*.293],[1,0,0],
      .181,.074,0xffbd23,honey,10)
  }
  r.motion(({t,step,air,run,action,glide,talk,charge,punch})=>{
    const lift=air*(1-glide), beat=t*11, soar=t*3.6+s*.28
    const reach=action*(s*punch<0?.31:1)
    const spread=max(glide,.71*air,reach)
    const balance=(.19+.09*s)*cue.wobble
    wing.rotation.set(.3*run*s*cos(step)-1.22*reach+.14*lift*sin(beat)-.13*glide,
      s*(.12*glide+.077*run),s*(.028*sin(t*3)+balance+.19*run+.23*talk+.46*charge+
      max(glide*(1.315+.12*sin(soar)),lift*(.93+.53*sin(beat)),.85*reach)))
    wrist.rotation.set(-.16*run*s*cos(step)+.16*glide,.14*s*glide,
      s*(.23*spread+.34*lift*sin(beat-.98)+.149*glide*sin(soar-1.08)))
    wrist.scale.set(1,.563+.789*spread,.72+.49*spread)
  })
}

function train(r:Rig,cue:Strut) {
  const fan=r.joint('train',[.107,.847,-.402],r.body)
  // The outer feather stands highest. Splay the shorter hooks out
  // sideways so each tip clears the one above in the chase camera.
  for(let i=0;i<5;i++) {
    plume(r,[.122,.623,-.297],[1.24+.03*i,2.69-.305*i,-.842-.046*i],
      [1.037+.057*i,1.706-.236*i,-1.526+.068*i],[1,0,.66],
      .166-.006*i,.113,0xffbf1d,0xffdb37,16)
  }
  r.motion(({t,run,step,air,glide})=>{
    fan.rotation.set(.044*cos(t*2.68-.96)+.114*run*sin(step*2-1.31)-.27*air-.195*glide,
      .047*sin(t*2)+.118*run*cos(step-.78)+.227*glide,-.033*cos(t*2)-.101*cue.poise+.158*cue.wobble)
    fan.scale.x=1+.14*glide
  })
}

type Strut={aside:number,poise:number,lift:number,plant:number,wobble:number}

function stare(r:Rig,s:number,cue:Strut) {
  const x=s*.226,y=1.694,z=.503
  const lid=r.joint('blink.'+s,[x,y,z])
  const start=r.positions.length
  // The olive rim stays round even when the pupils dart sideways.
  const rings=[[0,.031],[.62,.026],[.87,.02],[.98,.012],[1,-.002],[.91,-.044]]
  r.rings(rings.length-1,20,(v,_,a)=>{
    const [radius,h]=rings[Math.round(v*(rings.length-1))]
    return [x+.097*radius*sin(a),y+.094*radius*cos(a),z+h]
  },(_x,_y,_z,v)=>v<.5?0xd4e372:v<.7?0xa9be43:0x52631b)
  r.coat(start,'enamel')
  const dark=r.positions.length
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  r.oval([x,y,z+.029],[.049,.05,.013],ink,undefined,16)
  r.coat(dark,'ink')
  r.motion(({t,talk,glide,glance})=>{
    const blink=1-smooth(.035,.144,abs(t%5.18-2.81))
    lid.rotation.set(-.145,s*.56,0,'YXZ')
    lid.scale.y=1-.94*blink
    gaze.position.set(-.026*cue.aside+.012*glance,.004*talk-.011*glide,0)
  })
}

function roosterFace(r:Rig,cue:Strut) {
  for(const s of sides)stare(r,s,cue)
  const soft=r.positions.length
  const cap=r.joint('comb',[0,1.972,.143])
  // A single scalloped crest across the skull on a diagonal.
  // Along the ridge, top, bottom, half thickness.
  const ridge=[
    [-.475,2.107,2.103,.001],[-.451,2.185,2.004,.064],[-.393,2.24,1.979,.104],
    [-.309,2.257,1.953,.121],[-.246,2.222,1.936,.127],[-.226,2.357,1.929,.14],
    [-.206,2.434,1.924,.146],[-.12,2.46,1.916,.154],[-.043,2.427,1.913,.155],
    [.034,2.351,1.904,.155],[.051,2.453,1.909,.148],[.118,2.489,1.921,.141],
    [.197,2.466,1.932,.135],[.264,2.39,1.946,.127],[.287,2.295,1.957,.121],
    [.341,2.333,1.976,.11],[.407,2.306,2.013,.083],[.442,2.25,2.063,.049],
    [.456,2.168,2.164,.001],
  ]
  r.rings(ridge.length-1,16,(v,_,a)=>{
    const [along,top,bottom,radius]=ridge[Math.round(v*(ridge.length-1))]
    const side=radius*sin(a),y=bottom+(top-bottom)*(.5-.5*cos(a))
    const d=along-.21*(y-2)
    return [.72*d+.694*side,y,.11+.694*d-.72*side]
  },wash(0xc9121e,0xff3625,1.962,.387))
  r.coat(soft,'shell')

  // A very short bill. The upper half stays level as the lower half
  // hinges down, exposing a dark line between them.
  const bill=r.positions.length
  r.at(r.head)
  r.oval([0,1.571,.574],[.138,.039,.079],wash(0xee7412,0xffb728,1.55,.054),undefined,16)
  const beak=r.joint('beak',[0,1.554,.554])
  r.oval([0,1.532,.575],[.122,.027,.068],0xf28b15,undefined,16)
  r.coat(bill,'shell')
  const seam=r.positions.length
  const wattle=r.joint('wattle',[0,1.557,.626])
  r.rings(12,8,(v,_,a)=>{
    const u=2*v-1, radius=max(.001,1-u*u)**.5
    return [.133*u,1.549+.007*u*u+.01*radius*cos(a),.618-.027*u*u+.036*radius*sin(a)]
  },ink)
  r.coat(seam,'ink')
  r.motion(({step,run,t,air,talk,action})=>{
    cap.rotation.x=.053*sin(t*2.68-.56)+run*.21*sin(step*2-.88)-.21*air+.17*cue.plant-.13*cue.wobble
    cap.rotation.z=.116*run*sin(step)+.124*talk+.124*cue.poise+.19*cue.wobble
    beak.rotation.x=.56*talk+.245*action
    wattle.scale.y=1+2.52*talk+1.1*action
  })
}

/** A long inspection, one suspended foot, then a very short step. */
function ceremony(r:Rig) {
  const leg=r.body.parent!.getObjectByName('leg.1')!
  const knee=leg.getObjectByName('knee.1')!
  const foot=knee.getObjectByName('boot.1')!
  const cue:Strut={aside:0,poise:0,lift:0,plant:0,wobble:0}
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
      cue.wobble*=release
    }else{
      cue.aside=smooth(.71,.806,phase)-smooth(1.81,1.895,phase)
      cue.poise=smooth(.84,1.08,phase)-smooth(1.71,1.98,phase)
      cue.lift=smooth(1.12,1.28,phase)-smooth(1.625,1.737,phase)
      // The foot sticks. The rest of the bird needs two tries to stop.
      cue.wobble=smooth(1.71,1.86,phase)-1.46*smooth(1.86,2.03,phase)+.46*smooth(2.03,2.2,phase)
      cue.plant=smooth(1.69,1.77,phase)-smooth(1.77,1.93,phase)
    }
    last=t
    const {poise,lift,plant,wobble}=cue
    r.body.position.x=-.113*poise+.073*wobble
    r.body.position.y-=.042*plant
    r.head.rotation.x+=.121*plant
    r.body.rotation.z+=.082*poise-.098*wobble
    r.head.rotation.z-=.176*poise-.134*wobble
    r.head.rotation.y-=.172*poise
    // Swing the knee around the pear so the sole clears the breast.
    leg.position.y+=.087*lift
    leg.position.z=.181*lift
    leg.rotation.z+=.561*lift
    leg.rotation.x-=.89*lift
    knee.rotation.x+=.47*lift
    foot.rotation.x-=.29*lift
    foot.rotation.z=-.42*lift
  })
  return cue
}

/** A golden pear, an oversized fan and one very deliberate step. */
export function roosterArt():Actor {
  const r=new Rig('rooster',.545,1.209)
  r.feet(.238,.45,0xf39716,gold,.14,0,'fin')
  easeGlide(r)
  const cue=ceremony(r)
  trailFeet(r)
  r.coat(0,'shell')
  const down=r.positions.length
  breast(r)
  for(const s of sides) wings(r,s,cue)
  train(r,cue)
  r.coat(down,'feather')
  roosterFace(r,cue)
  return r.finish(.54)
}

const copper=0xa04d2d, fin=0xff8126, scales=0xffcf15
const notch:Point=[.842,1.081,-.926]

/** Broad forehead, tucked lower flanks and a full chin. Turn the narrow
 * end out beside the belly so both tips clear the cheek in front view. */
function koi(r:Rig) {
  r.at(r.body)
  const body=r.bind!(0,0)[0]
  const tail=r.joint('fluke',[.138,.984,-.486])
  const stem=r.bind!(0,0)[0]
  const fork=r.joint('fork',notch,tail)
  const tip=r.bind!(0,0)[0]
  // z, lateral radius, vertical radius, centre height, lateral offset
  const sections=[
    [-.977,.003,.004,1.103,.912],[-.952,.086,.072,1.092,.879],
    [notch[2],.133,.101,notch[1],notch[0]],[-.853,.151,.109,1.048,.72],
    [-.774,.175,.128,1.004,.584],[-.695,.217,.169,.974,.442],
    [-.581,.287,.244,.958,.253],[-.461,.356,.361,.986,.105],
    [-.3,.411,.511,1.045,.028],[-.121,.472,.631,1.09,0],
    [.046,.519,.695,1.096,0],[.199,.529,.685,1.092,0],
    [.337,.498,.61,1.112,0],[.453,.438,.51,1.134,0],
    [.55,.36,.418,1.154,0],[.624,.282,.324,1.173,0],
    [.68,.201,.228,1.187,0],[.715,.105,.126,1.192,0],[.728,.001,.001,1.193,0],
  ]
  const section=(v:number)=>sections[Math.round(v*(sections.length-1))]
  r.bind=(_,v)=>{
    const z=section(v)[0]
    return z<-.774?[stem,tip,smooth(-.774,notch[2],z)]:[body,stem,smooth(-.3,-.774,z)]
  }
  const back=wash(scales,0xffdf29,1.12,.62), belly=new Color(0xfff9dc), flank=new Color(0xff9c14)
  const taper=(z:number)=>.28*smooth(-.58,.08,z)*smooth(.62,.23,z)
  r.rings(sections.length-1,40,(v,_,a)=>{
    const [z,w,h,y,x]=section(v)
    const under=cos(a)
    return [x+w*sin(a)*(1-taper(z)*under),y-h*under,z]
  },(x,y,z)=>{
    const cream=smooth(.064,-.035,y-.952-.157*z+.62*x*x)*smooth(-.7,-.26,z)
    return back(x,y).lerp(flank,smooth(.3,-.68,z)).lerp(belly,cream)
  })
  // Trace the gill slits on the curved flank between adjacent sections.
  r.at(r.body)
  for(const s of sides)for(const i of [9,10]){
    const [z,w,h,y]=sections[i], [next,width,height,center]=sections[i+1]
    r.rings(9,8,(v,_,a)=>{
      const k=.19+.55*(2*v-1)**2, rise=1.078+.327*v
      const u=(rise-y-k*(center-y))/(h+k*(height-h))
      const depth=z+k*(next-z)
      const x=(w+k*(width-w))*Math.sqrt(1-u*u)*(1+taper(depth)*u)
      return [s*(x+.014*sin(a)*sin(PI*v)),rise,depth+s*.024*cos(a)*sin(PI*v)]
    },0xc76419)
  }
  return {tail,fork}
}

/** Cut a V into a vertical fan. The two blades sweep away from the notch
 * and fold back along the local direction of the tail during a kick. */
function caudal(r:Rig,fork:Rig['body'],s:number) {
  r.at(fork)
  const base=r.bind!(0,0)[0]
  const lobe=r.joint('lobe.'+s,notch,fork)
  const end=r.bind!(0,0)[0]
  r.bind=(_,v)=>[base,end,smooth(.14,.89,v)]
  const red=new Color(0xf36513), edge=new Color(0xffdb3b), paint=new Color()
  const dx=.74, dz=-.673
  r.rings(14,16,(v,_,a)=>{
    const u=.5-.5*cos(PI*v), arc=sin(PI*v)
    const width=.183*(1-u)+.114*arc
    const depth=s*(.081*(1-u)+.019*arc)*sin(a)
    const sweep=.112+.107*u+.52*u*u-width*cos(a)
    return [notch[0]+dx*sweep-dz*depth,notch[1]+s*u*(.567+.052*s)+.071*u*u,
      notch[2]+dz*sweep+dx*depth]
  },(_x,_y,_z,v,u)=>paint.copy(red).lerp(edge,clamp(.04+.53*v+.43*smooth(.1,.96,cos(TAU*u)))))
  const axis=new Vector3(dz,0,-dx).normalize()
  r.motion(({t,step,run,glide,action,charge})=>{
    const beat=4.12*t-2.24
    const fold=.062*sin(beat)+.104*run*sin(step-1.94)+.486*glide*cos(beat)**2+.22*charge-.115*action
    lobe.quaternion.setFromAxisAngle(axis,s*fold)
  })
}

/** Short rounded sculls. Keep the grip in the thick part of the blade
 * and let only the trailing web ripple. */
function paddle(r:Rig,s:number) {
  const arm=r.joint('paddle.'+s,[s*.41,.934,.115])
  const base=r.bind!(0,0)[0]
  const fringe=r.joint('rays.'+s,[s*.703,.673,.205],arm)
  const ends=r.bind!(0,0)[0]
  r.bind=(_,v)=>[base,ends,smooth(.55,.965,v)]
  const edge=new Color(0xffdc76), pigment=new Color(fin), paint=new Color()
  r.rings(12,24,(v,_,a)=>{
    const u=.5-.5*cos(PI*v), k=s*sin(a), w=sin(PI*v)
    const ray=cos(3*PI*k)
    const reach=u-(.073*k+.014*ray)*w*w
    const depth=(.087+.008*ray)*w*cos(a)
    return [s*(.364+.664*reach-.248*reach*reach+.62*depth),1.006-.384*reach-.063*reach*reach+.78*depth,
      .115+.124*u+k*w*(.126+.1*u)-.41*depth]
  },(_x,_y,_z,v,u)=>paint.copy(pigment).lerp(edge,
    clamp(.084+.065*cos(3*PI*sin(TAU*u))+.79*smooth(.46,.94,v))))
  r.motion(({t,step,air,run,action,talk,charge,glide,punch})=>{
    const swim=max(glide,.56*air), beat=4.12*t
    const stroke=sin(beat+.85*s), reach=action*(s*punch<0?.32:1)
    arm.rotation.set(.12*stroke+run*.62*s*cos(step-.24)-1.32*reach+swim*.61*cos(beat+.85*s),
      s*(.31*swim*cos(beat)+.17*charge),
      s*(.155*s-.034+.162*stroke+run*(.179+.23*s*sin(step-.52))+swim*(.703+.54*stroke)+.63*talk+.24*reach))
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
    [.531,.082,.088,0,x],[.64,.073,.064,0,x]],wash(0xde651a,scales,.17,.36),12)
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
    const pitch=2.63*tuck-.61*lift*reach
    // The long toe passes directly below the ankle midway through the
    // kick. Lift the heel by the vertical projection of the web.
    const clearance=.534*sin(pitch)+h*max(0,cos(pitch))-h
    const up=max(clearance,.208*lift+tuck*(.261+.052*s*sin(4.12*t-1)))
    const stride=.368*reach-tuck*.407-.27*sin(PI*tuck)
    const bend=.104*lift+.113*charge+.078*tuck
    knee.position.set(0,.34-hip+.5*up,.5*stride+bend)
    boot.position.set(0,h-.34+.5*up,.5*stride-bend)
    boot.rotation.set(pitch,s*(.115-.206*tuck),0)
  })
}

function fishEye(r:Rig,s:number){
  const x=.155*s, y=1.306, z=.691
  const lid=r.joint('blink.'+s,[x,y,z])
  const gaze=r.joint('gaze.'+s,[x,y,z],lid)
  const start=r.positions.length
  r.oval([x,y,z],[.037,.039,.021],0x171522,undefined,16)
  r.coat(start,'ink')
  r.motion(({t,glance,action})=>{
    // Long stare, one abrupt sideways glance, then a delayed blink.
    const phase=t%4.41
    const look=smooth(1.42,1.51,phase)-smooth(2.19,2.27,phase)
    const blink=1-smooth(.037,.134,abs(phase-2.37))
    lid.rotation.set(-.277,s*.412,0,'YXZ')
    lid.scale.y=1-.93*blink
    gaze.position.set(.017*look+.011*glance,.006*action,0)
  })
}

/** Sweep one continuous profile from the upper lip through the dark
 * seam to the lower lip. Only the centre drops into a gulp. */
function fishLip(r:Rig) {
  const lips=r.joint('lips',[0,1.124,.719])
  const lip=r.bind!(0,0)[0]
  const mouth=r.joint('mouth',[0,1.124,.719],lips)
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
    return [.17*k,1.124+.02*k*k+.004*k+w*y,.731-.036*k*k+w*z]
  },(_x,_y,_z,_v,u)=>profile[Math.round(u*profile.length)][3])
  r.coat(start,'enamel')
  r.motion(({t,talk,action,glide})=>{
    const inhale=smooth(.54,.98,sin(4.12*t-.79))
    const open=max(.101*talk,.062*action,.047*glide*inhale)
    mouth.position.y=-open
    lips.scale.x=1-3.93*open
    lips.position.z=.719+.24*open
  })
}

/** The thin copper seal and the little pilot light lift off separately. */
function divingKit(r:Rig) {
  r.at(r.body)
  const rim=r.positions.length
  r.rings(8,40,(v,_,a)=>{
    const up=cos(a), wire=sin(TAU*v)
    return [(.325+.016*wire)*sin(a),1.234+(.258+.016*wire)*up,
      .591+.064*up*up-.038*up+.018*up**3+.023*cos(TAU*v)-.013*wire]
  },(_x,_y,_z,v)=>v<.15||v>.85?0xdc8c42:copper)
  for(const s of sides) {
    r.oval([s*.526,1.187,.252],[.048,.073,.079],copper,[0,s*.271,0])
    r.oval([s*.557,1.19,.272],[.018,.041,.044],0x123954,[0,s*.32,0],10)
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
  plume(r,[0,1.687,.118],[.184,2.049,-.293],[.079,1.21,-.491],[1,0,0],.154,.062,fin,gold,12)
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
    r.body.rotation.x+=swim*(.482+.091*cos(beat))-.139*run
    r.body.position.y+=.062*swim*sin(beat-.48)-.084*run*sin(step)**2
    tail.rotation.set(.064*sin(beat-.51)-.393*swim+.036*run,
      .77*swim+(.094*(1-run)+.427*swim)*sin(beat-.88)+run*(.53-.105*sin(step+.53))+.134*action,
      .166*swim*sin(beat-.88))
    fork.rotation.set(.112*swim*cos(beat-1.71),
      (.153*(1-run)+.365*swim)*sin(beat-1.81)+run*(-.077-.092*sin(step-.16)),
      (.076+.192*swim)*sin(beat-1.81)+.164*talk-.021*run)
  })
  return r.finish(.39)
}
