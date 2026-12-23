import { mix, smooth, TAU } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { PI, abs, sin, cos, max, exp } = Math

/** Shallow eyes set tangent to the skin. The dark rim stays on the face
 * while the pupil and both reflections track a glance inside it. */
function eye(r:Rig,s:number,center:Point,radius:number,iris:number,pitch:number,yaw:number) {
  const [x,y,z]=center, start=r.positions.length
  const lid=r.joint('blink.'+s,center)
  lid.rotation.set(pitch,s*yaw,0,'YXZ')
  const rim=r.bind!(0,0)[0]
  const gaze=r.joint('gaze.'+s,center,lid)
  const pupil=r.bind!(0,0)[0]
  const lens=[[0,.405],[.5,.374],[.64,.32],[.72,.28],[.91,.19],[1,.09],[1.05,-.41]]
  r.bind=(_,v)=>[pupil,rim,smooth(.17,.74,v)]
  r.rings(lens.length-1,20,(v,_,a)=>{
    const [w,d]=lens[Math.round(v*(lens.length-1))]
    return [x+radius*w*sin(a),y+radius*w*cos(a),z+radius*d]
  },(_,py,__,v)=>v>.4&&v<.75&&py<y+.022?iris:ink)
  r.at(gaze)
  r.oval([x-.27*radius,y+.28*radius,z+.39*radius],[.19*radius,.2*radius,.09*radius],0xfffefa,undefined,8)
  r.oval([x+.29*radius,y-.2*radius,z+.39*radius],[.081*radius,.083*radius,.05*radius],ivory,undefined,6)
  r.coat(start,'glass')
  const brow=r.joint('brow.'+s,[x,y,z])
  r.rings(8,6,(v,_,a)=>{
    const k=2*v-1, w=radius*(.17-.14*k*k)
    return [x+.78*radius*k,y+.14*radius*(1-k*k)-w*sin(a),z+w*cos(a)]
  },ink)
  const rest=brow.position.clone()
  r.motion(({t})=>{
    const blink=1-.94*(1-smooth(.016,.116,abs(t%3.98-2.65)))
    lid.scale.y=blink
    lid.scale.z=.55+.45*blink
  })
  r.at(r.head)
  return {lid,gaze,brow,rest}
}

// Naiwa Hub credits the name 奶豆 to 奶史_’s 《选择你的奶伴》.
// The skating stride, rolling start and racing kit are game inventions.
function skate(r:Rig,s:number,petrol:number) {
  const x=s*.239, z=.046, start=r.positions.length
  const leg=r.joint('leg.'+s,[x,.35,z],r.body.parent!)
  const knee=r.joint('knee.'+s,[x,.215,z],leg)
  r.oval([x,.233,z],[.079,.165,.083],0xd9791f,undefined,12)
  const boot=r.joint('boot.'+s,[x,.115,z],knee)
  // The little burnt ends stand flat on their own without the outriggers.
  r.lathe([[0,0,0,z,x],[.007,.086,.115,z+.02,x],[.062,.106,.151,z+.031,x],
    [.124,.091,.117,z+.013,x],[.177,.068,.067,z,x],[.19,0,0,z,x]],0x853619,16)
  r.coat(start,'shell')
  const wheels=r.positions.length
  for(const d of sides){
    const axle:Point=[x+s*.093,.047,z+d*.081]
    r.pillar(axle,.047,.047,.054,petrol,12,[0,0,PI/2])
    r.pillar(axle,.019,.019,.061,gold,8,[0,0,PI/2])
  }
  r.coat(wheels,'leather')
  r.prop(wheels)
  r.motion(({step,run,air,charge,climb})=>{
    // Short, frantic recovery. Sweep the toe out and flick it up before
    // setting both wheels down together for the whole return stroke.
    const beat=step*1.73, tuck=sin(r.body.parent!.rotation.x*.5)
    const stride=run*(1-tuck), lift=max(0,s*sin(beat))*stride
    leg.position.set(x+s*(.126*lift+.042*charge-.081*tuck+.114*air),
      .35+.063*lift+(.098+.014*s)*air+.173*tuck,z-s*.094*stride*cos(beat)+.23*s*air)
    knee.rotation.x=s*.35*lift*cos(beat)
    boot.rotation.set(-knee.rotation.x-.32*lift-.54*s*air,s*(.12+.38*lift),-.096*s*lift)
    if(climb!==undefined){
      leg.position.y+=.092*(1+s*cos(climb))
      leg.position.z+=.122*s*sin(climb)
    }
  })
  r.at(r.body)
}

export function beanArt():Actor {
  const r=new Rig('bean',.42)
  const petrol=0x133950, aqua=0x2ac8b8, orange=0xff7431, lemon=0xffda56
  const model=r.body.parent!
  let glanceUp=0, focus=0
  r.motion(({t,step,run,air,action,charge,climb})=>{
    const phase=model.rotation.x
    // Ease off the line, whip over the crown, then coast onto the skates.
    // The rig samples ground support after this callback.
    model.rotation.x=phase-.61*sin(phase)
    const tuck=sin(phase*.5)
    const idle=(1-run)*(1-air)*(1-charge)*(1-action)*(1-tuck)
    // Eyes move first. Tip the whole bean towards the noise, hold, drop.
    const beat=t%3.68
    glanceUp=idle*smooth(.77,.85,beat)*(1-smooth(1.62,1.71,beat))
    const listen=idle*smooth(.94,1.21,beat)*(1-smooth(1.72,1.93,beat))
    focus=max(run*.51,charge,action*.85,tuck)
    // Cancel the shared running bob and counterturn. Above the ankles
    // there's almost no sign of how fast this thing is going.
    r.body.position.x=-.026*run*sin(step)
    r.body.position.y=max(.332,r.body.position.y+.06*charge-.104*run*sin(step)**2+.036*tuck)
    if(climb===undefined)r.body.rotation.x-=.19*listen+.054*run+.104*charge+.11*sin(phase)
    r.body.rotation.y+=.158*run*cos(step)+.18*listen
    r.body.rotation.z+=.094*listen-.036*run*sin(step)+.245*tuck
  })
  for(const s of sides)skate(r,s,petrol)

  // One low, sloping seed with an off-centre notch between the lobes.
  // Map the detachable tread through the same surface as the skin.
  function bean(x:number,h:number,z:number,lift=0):Point {
    const dent=.149*exp(-20*(x+.074)**2)*max(h,0)**4
    return [x*(.852+.027*h+lift),.855+h*(.645+lift)+.076*x-dent,z*(.675+lift-.013*h)]
  }
  const skin=r.positions.length
  r.rings(28,40,(v,_,a)=>{
    const b=PI*(v-.5)
    return bean(cos(b)*sin(a),sin(b),cos(b)*cos(a))
  },wash(0xed9020,lemon,.21,1.16))
  r.coat(skin,'shell')
  const tread=r.positions.length, cols=12, rows=32
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=1-2*i/cols, edge=abs(u)
    const a=-1.03+2.48*j/rows-.16*edge
    const b=u*(.194+.025*cos(a*2))
    const lift=edge===1||!j||j===rows?-.019:.023
    const arrow=j===9||j===10||j===15||j===16||j===26||j===27
    const paint=edge>.8?orange:arrow?ivory:edge>.55?aqua:petrol
    r.vertex(...bean(sin(b),sin(a)*cos(b),-cos(a)*cos(b),lift),paint)
    const k=tread/3+j*(cols+1)+i
    if(i&&j)r.quad(k-cols-2,k-cols-1,k,k-1)
  }
  r.coat(tread,'leather')
  r.prop(tread)

  for(const s of sides){
    // Flat ink eyes. A short straight lid sits against each dot until
    // something catches the bean's attention.
    const x=s*.46, h=.127-s*.054
    const center=bean(x,h,Math.sqrt(1-x*x-h*h),.005)
    const start=r.positions.length
    const lid=r.joint('blink.'+s,center)
    lid.rotation.set(-.14+s*.062,s*.39,0,'YXZ')
    const gaze=r.joint('gaze.'+s,center,lid)
    r.rings(8,16,(v,_,a)=>{
      const b=PI*(v-.5)
      return [center[0]+.069*cos(b)*sin(a),center[1]+.064*Math.min(.58,sin(b)),
        center[2]+.023*cos(b)*cos(a)]
    },ink)
    const brow=r.joint('brow.'+s,center,lid)
    r.oval(center,[.094,.016,.021],ink,undefined,12)
    r.coat(start,'ink')
    r.motion(({t,glance})=>{
      const blink=1-.88*(1-smooth(.022,.097,abs(t%3.68-2.15)))
      lid.scale.y=blink*(1-.27*focus+.16*glanceUp)
      gaze.position.set(.022*glanceUp+.023*glance,.016*glanceUp,0)
      brow.position.set(.007*glanceUp,.034+.07*glanceUp-.009*focus,.006)
      brow.rotation.z=s*(.33*focus-.093*glanceUp)
    })

    const armStart=r.positions.length
    const hand=r.arm(s,[s*.702,.747,.022],[s*.742,.537,.144],.094,0xef9825,0xe78b21)
    r.coat(armStart,'shell')
    const arm=hand.parent!.parent!, restX=hand.position.x
    const hub=r.positions.length, cx=s*.808
    const wheel=r.joint('hub.'+s,[cx,.543,.144],hand)
    r.oval([cx,.543,.144],[.056,.119,.119],petrol,undefined,16)
    r.ring([cx+s*.035,.543,.144],.087,.015,orange,[0,PI/2,0],16)
    r.oval([cx+s*.054,.543,.144],[.018,.033,.033],lemon)
    for(let i=0;i<3;i++) {
      const a=TAU*i/3
      r.beam([cx+s*.051,.543,.144],[cx+s*.042,.543+.076*sin(a),.144+.076*cos(a)],.013,aqua)
    }
    r.coat(hub,'enamel')
    r.prop(hub)
    r.motion(({step,run,action,charge,punch})=>{
      const tuck=sin(model.rotation.x*.5)
      arm.rotation.x+=(.97*(1-action)-s*.61*cos(step))*run
      arm.rotation.z+=s*(.74*max(0,s*punch)-.21*tuck)
      wheel.rotation.x=step+TAU*action-.71*charge+model.rotation.x
      wheel.scale.setScalar(1+.13*charge)
      hand.rotation.z=s*(.09+.28*run-.24*charge)
      hand.position.x=restX-s*.064*tuck
    })
  }
  r.at(r.body)
  // Anchor the two ends on the curved skin. Pull the middle up into
  // a tight frown under load, opening only the lower edge for speech.
  const mouth=r.positions.length, cheek=r.bind!(0,0)[0]
  const smile=r.joint('mouth',[0,.826,.68])
  const jaw=r.bind!(0,0)[0]
  const lip=r.joint('lip',[0,.826,.68],smile)
  const lower=r.bind!(0,0)[0]
  let edge=0, bend=0
  r.bind=()=>[cheek,edge>.01?lower:jaw,bend]
  r.rings(16,8,(v,_,a)=>{
    const k=2*v-1,w=.017-.011*k*k
    edge=sin(a)
    bend=1-k*k
    return [.169*k,.826+.019*k*k-w*edge,.68-.013*k*k+w*cos(a)]
  },ink)
  r.coat(mouth,'ink')
  const rest=smile.position.y
  r.motion(({talk})=>{
    smile.position.y=rest+.049*focus
    lip.position.y=-.074*talk
  })
  return r.finish(.55)
}

/** A single rising ribbon of toffee. The groove winds through the neck
 * and fades into the bent tip before the last turn can close into a cap. */
export function tricksterArt():Actor {
  const r=new Rig('trickster',.344)
  const plum=0x532449, berry=0x983c5f, lime=0xc4fb4a, mint=0x79e79e
  const body=r.bind!(0,0)[0]
  // The two soles are patches of the same underside. Peel up just one
  // edge to shuffle, keeping the centre and the opposite patch planted.
  const base=r.joint('base',[0,0,0],r.body.parent!)
  const sole=r.bind!(0,0)[0]
  const feet=sides.map(s=>{
    const foot=r.joint('boot.'+s,[s*.28,0,0],base)
    r.motion(({step,run})=>{
      const lift=max(0,s*sin(step))*run
      foot.position.set(s*.28,.043*lift,-s*.056*run*cos(step))
    })
    return r.bind!(0,0)[0]
  })
  const curl=r.joint('swirl',[-.062,1.35,0])
  const tip=r.bind!(0,0)[0]
  const skin=r.positions.length, glaze=wash(0xe97c12,0xffdf66,.06,1.34)
  const sections=coilSections()
  let lateral=0, fold=0
  r.bind=y=>{
    if(y<.046){
      const peel=smooth(.03,.36,abs(lateral))*smooth(.046,.017,y)
      return [feet[lateral<0?0:1],sole,1-peel]
    }
    return y<.64?[body,sole,smooth(.64,.046,y)]:[body,tip,smooth(1.31,1.7,y)]
  }
  r.rings(sections.length-1,40,(v,_,a)=>{
    const [y,outer,x,z]=sections[Math.round(v*(sections.length-1))]
    // Draw samples into the crease as it climbs. Let the whole turn
    // round out on either side and dissolve before the narrow hook.
    const phase=TAU*(y-.839-.081*smooth(1.04,1.43,y))/.537-a
    const depth=smooth(.136,.369,y)*smooth(1.627,1.299,y)
    fold=depth*(.5+.5*cos(phase))**3
    const radius=outer*(1-.282*fold)
    lateral=x+radius*sin(a)
    return [lateral,y-.023*depth*sin(phase),z+.892*radius*cos(a)]
  },(x,y)=>glaze(x,y).multiplyScalar(1-.55*fold))
  r.coat(skin,'shell')
  let snap=0
  r.motion(({t,step,run,action,charge,air,climb})=>{
    snap=smooth(.12,.88,action)*(1-.36*charge)
    // Cinch the middle on the push. On release the bottom stays put,
    // the face recoils to one side and the tip flicks the other way.
    const push=run*sin(step)
    r.body.position.x=.068*push-.072*snap
    r.body.position.y+=.042*charge-.175*run*sin(step)**2+.048*snap
    if(climb===undefined){
      r.body.rotation.x=.72*r.body.rotation.x-.082*run-.104*charge-.064*action
      r.body.rotation.z=.018*sin(t*1.8)+.057*push-.077*charge+.144*snap
    }
    base.rotation.y=.53*r.body.rotation.y+.142*run*cos(step-.62)
    curl.rotation.set(.16*run*sin(step-.84)+.31*charge-.17*snap,
      -.25*run*sin(step-.6)-.32*charge+.42*snap,
      .079*sin(t*2.1)+.23*run*cos(step-.8)-.64*snap+.25*charge+.16*air)
  })

  // A pair of low, straight lids. No catchlights. The little sideways
  // check comes and goes long before the next slow blink.
  for(const s of sides){
    const x=s*.157-.02, y=1.166, z=.481, start=r.positions.length
    const lid=r.joint('blink.'+s,[x,y,z])
    lid.rotation.set(-.23,s*.294,0,'YXZ')
    const gaze=r.joint('gaze.'+s,[x,y,z],lid)
    r.rings(8,16,(v,_,a)=>{
      const w=sin(v*PI)
      return [x+.066*w*sin(a),y+.068*w*cos(a),z+.025*cos(v*PI)]
    },(_,py)=>py<y-.037?0x487644:ink)
    const brow=r.joint('brow.'+s,[x,y,z])
    r.rings(8,6,(v,_,a)=>{
      const k=2*v-1,w=.014-.011*k*k
      return [x+.091*k,y+.006*k*k-w*sin(a),z-.009*k*k+w*cos(a)]
    },ink)
    r.coat(start,'ink')
    const rest=brow.position.clone()
    r.motion(({t,charge,glance})=>{
      const blink=1-smooth(.043,.181,abs(t%4.67-3.19))
      const check=smooth(.84,.94,sin(2.21*t))*(1-snap)
      const open=(.54-.31*charge+.51*snap)*(1-.94*blink)
      lid.scale.y=open
      lid.scale.z=.65+.35*open
      gaze.position.x=.014*check+.01*glance-.008*snap
      const lift=.049*open+.026*snap
      brow.position.set(rest.x,rest.y+lift,rest.z+.018-.25*lift)
      brow.rotation.set(-.24,s*.29,.024+s*(.097*charge-.11*snap),'YXZ')
    })
  }
  const grin=r.joint('mouth',[-.018,1.051,.523])
  const mouth=r.bind!(0,0)[0], lip=r.positions.length
  let lower=0
  r.bind=()=>[body,mouth,lower]
  r.rings(14,8,(v,_,a)=>{
    const k=2*v-1, w=.014-.009*k*k
    lower=(.5+.5*sin(a))*(1-k**4)
    return [-.018+.102*k,1.051+.028*k*k+.005*k-w*sin(a),.523-.021*k*k+w*cos(a)]
  },ink)
  r.coat(lip,'ink')
  const restY=grin.position.y
  r.motion(({talk,charge})=>{
    const drop=.067*talk+.037*snap
    grin.position.y=restY-drop
    grin.position.z=.523+.23*drop
    grin.scale.x=1+.19*charge-.54*snap
  })

  // The refill pouch sits low on the trailing side of the bottom coil.
  const pouch=r.positions.length
  r.bind=y=>[body,sole,smooth(.64,.046,y)]
  r.oval([.278,.423,-.583],[.191,.178,.096],plum,[0,-.4,.23],16)
  r.oval([.301,.428,-.651],[.147,.138,.041],berry,[0,-.4,.23],16)
  r.lathe([[.335,.004,.004,-.692,.31],[.393,.068,.034,-.693,.316],
    [.447,.053,.028,-.692,.32],[.531,.002,.002,-.688,.34]],lime,12)
  r.coat(pouch,'leather')
  r.prop(pouch)
  for(const s of sides){
    const shoulder:Point=s<0?[-.596,.819,.019]:[.658,.752,.019]
    const sleeve=r.positions.length
    const hand=r.arm(s,shoulder,[s*.813,.354,.214],.079,berry,plum)
    r.oval([s*.788,.371,.27],[.042,.056,.044],plum)
    r.coat(sleeve,'leather')
    const elbow=hand.parent!,arm=elbow.parent!
    r.motion(({run,step,charge,action,talk,glide,air})=>{
      const strike=s>0?1:.48
      arm.rotation.x=.028+s*.38*run*cos(step-.42)-.14*charge-1.17*strike*snap-.27*talk
      arm.rotation.z=s*(.04+.27*air+.53*glide+.17*charge+.32*snap)
      elbow.rotation.x=-.136*run-.21*charge-.24*talk
      hand.rotation.x=-arm.rotation.x-elbow.rotation.x-.23*action
      hand.rotation.z=s*(-.124+.21*charge-.36*snap)
    })
    if(s<0)continue
    const trap=r.positions.length
    r.oval([.824,.376,.396],[.19,.086,.166],plum,undefined,16)
    r.oval([.824,.433,.396],[.16,.034,.148],lime)
    const jaw=r.joint('snap',[.824,.462,.26],hand)
    r.oval([.824,.491,.396],[.183,.072,.163],berry,undefined,16)
    r.oval([.824,.537,.396],[.102,.047,.093],lime)
    for(const side of sides)r.pillar([.824+side*.079,.442,.503],.006,.037,.087,ivory,6)
    r.coat(trap,'enamel')
    const fumes=r.positions.length
    const vapor=r.joint('fumes',[.824,.574,.396],jaw)
    for(let i=0;i<3;i++){
      const size=.055-i*.011
      r.oval([.851+.046*sin(4*i),.654+i*.106,.39-.027*i],[size,size,size],i===1?mint:lime,undefined,10)
    }
    r.coat(fumes,'glass')
    r.prop(trap)
    r.motion(({t,charge})=>{
      jaw.rotation.x=-.196-.093*sin(4*t)-.81*charge+.195*snap
      vapor.scale.setScalar(.77+.11*sin(5*t)+.28*charge-.59*snap)
      vapor.rotation.set(-jaw.rotation.x,0,-.34+.22*sin(3*t))
    })
  }
  return r.finish(.48)
}

function coilSections() {
  // Cubic B-spline controls: height, radius, lateral and forward offset.
  // The last few sections sweep back across the centre before tapering.
  const profile=[
    [.006,-.43,0,0],[.006,0,0,0],[.006,.43,0,0],[.018,.626,0,0],
    [.117,.778,0,0],[.254,.811,.009,0],[.415,.804,.024,-.019],
    [.565,.723,.036,-.027],[.711,.676,.021,-.007],[.86,.652,-.006,.021],
    [.994,.566,-.018,.032],[1.129,.541,-.018,.031],[1.256,.518,-.027,.019],
    [1.391,.423,-.081,-.016],[1.513,.32,-.171,-.073],[1.61,.222,-.192,-.092],
    [1.702,.152,-.085,-.047],[1.79,.103,.069,.053],[1.878,.052,.127,.106],
    [1.953,0,.088,.087],[2.028,-.052,.049,.068],
  ]
  // Extrapolate one control at each end so both poles close at radius zero.
  const spans=profile.length-3
  return Array.from({length:4*spans+1},(_,row)=>{
    const i=Math.min(spans-1,Math.floor(row/4)), f=row/4-i
    return profile[i].map((p,k)=>((1-f)**3*p+(4-6*f*f+3*f**3)*profile[i+1][k]
      +(1+3*f+3*f*f-3*f**3)*profile[i+2][k]+f**3*profile[i+3][k])/6)
  })
}

export {veilArt} from './longtail.ts'
