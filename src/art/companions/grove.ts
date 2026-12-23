import { decay, mix, smooth, TAU } from '../../engine/math.ts'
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

/** Milk skin lifted at one point, turned back at the face and folded
 * across the nape. The guardian and barrier gestures are original. */
function hood(r:Rig) {
  r.at(r.body)
  const base=r.bind!(0,0)[0]
  const shoulder=r.joint('mantle',[0,1.205,0],r.body)
  const middle=r.bind!(0,0)[0]
  const edge=r.joint('selvedge',[0,1.119,0],shoulder)
  const hem=r.bind!(0,0)[0]
  const corner=r.joint('curl',[-.25,1.88,0],r.head)
  const tip=r.bind!(0,0)[0]
  r.at(r.head)
  const face=r.bind!(0,0)[0]

  // One sheet from the underside of the hem through the neck to the
  // pinched corner. The small return above the eyes exposes its underside.
  const section=[
    // height, half width, depth, offset, slope
    [1.205,.444,.397,0,0],[1.29,.486,.413,0,0],[1.411,.536,.435,0,0],
    [1.535,.545,.444,0,0],[1.665,.514,.441,0,0],[1.751,.491,.43,0,.05],
    [1.793,.47,.407,0,.09],[1.806,.456,.397,0,.106],[1.842,.442,.382,0,.126],
    [1.892,.416,.354,-.019,.145],[1.946,.38,.301,-.063,.155],
    [1.997,.34,.25,-.129,.146],[2.044,.304,.198,-.197,.128],
    [2.086,.251,.151,-.26,.096],[2.133,.194,.11,-.331,.058],
    [2.178,.122,.067,-.418,.019],[2.192,.062,.031,-.499,-.013],
    [2.16,0,0,-.566,0],
  ]
  const drops=[.08,.56,.94,1,.98,.89,.71,.52,.32,.14]
  const start=r.positions.length, neck=drops.length
  const milk=wash(0xffc06a,0xfff6cf,.48,1.21)
  // A raised ridge and a smaller compression fold on its lee side.
  const ridge=(u:number)=>.104*exp(-15*u*u)-.086*exp(-37*(u-.29)**2)
    +.062*exp(-50*(u-.54)**2)-.043*exp(-43*(u+.32)**2)
  let row=0,pull=0,crease=0,lip=0
  r.bind=y=>{
    if(row<neck)return [middle,row===0||row>=neck-3?base:hem,pull]
    if(y<1.411)return [base,face,smooth(1.205,1.411,y)]
    return [face,tip,pull]
  }
  r.rings(neck+section.length-1,64,(v,_,a)=>{
    row=Math.round(v*(neck+section.length-1))
    const s=sin(a),c=cos(a)
    if(row<neck){
      const drop=drops[row]
      const point=(.5+.5*cos(a-3.48))**5
      const flap=(.5+.5*cos(a+1.03))**9
      const end=.846+.136*c-.179*point-.13*flap+.067*sin(3*a+.43)
        -.16*exp(-29*(s-.47)**2)*max(0,c)
      const width=.444+(.181+.084*flap)*drop**1.5-(row<4?.046:0)-(row===0?.08:0)
      crease=ridge(s-.075-.42*drop+.056*sin(8*drop))*max(0,-c)
        +(.053*sin(5*a+1.8*drop)+.031*cos(8*a-.9*drop))*drop
      pull=row===0?1:row>=neck-3?smooth(.56,0,drop):(.24+.76*max(point,flap))*smooth(.21,.94,drop)
      return [(width+crease)*s,mix(1.205,end,drop),(width-.047+crease)*c-.069*drop]
    }
    const k=row-neck, [y,w,d,x,tilt]=section[k]
    // The loose top layer turns over on one side only. Continue the
    // back pleats unbroken down to the hem.
    lip=smooth(-.43,.62,c+.34*s)
    const brow=smooth(5,8,k)*smooth(14,8,k)*lip
    const u=s-.075+.64*(y-1.205)
    const side=sin(5*a+4*y)+.72*cos(8*a-1.1*y)+.24*sin(13*a+6*y)
    crease=ridge(u)*max(0,-c)+.052*side*smooth(.61,1,abs(s))*smooth(0,3,k)
    const ripple=crease*w/.444+brow*(.146+.033*cos(9*a))
    pull=smooth(1.83,2.17,y)*smooth(.18,-.45,x+w*s)
    return [x+(w+ripple)*s,y-tilt*s+brow*(.045*sin(5*a)-.034),
      c*(d+ripple+.12*s*s*smooth(0,3,k)*smooth(14,8,k)*max(0,c))]
  },(x,y)=>row<3?0xcc753b:row===3||(row===neck+6&&lip>.5)?0xe58832:
    row===4||(row===neck+8&&lip>.5)||crease>.055?0xfffce1:
    crease<-.026?0xf6ba69:milk(x,y))
  r.coat(start,'cloth')
  return {shoulder,edge,corner}
}

export function veilArt():Actor {
  const r=new Rig('veil',.525,1.254)
  const deep=0x164160, jade=0x13af9c, foam=0x9cfff0
  r.feet(.207,.551,jade,deep,.132)
  const skirt=r.joint('sweep',[0,1.198,0],r.body)
  const satin=wash(deep,jade,.29,.72), skirtStart=r.positions.length
  r.rings(12,40,(v,_,a)=>{
    const flute=cos(6*a+1.88*v+.61*sin(a))
    const radius=.279+(.207+.046*flute)*(1-v)**2
    return [radius*sin(a),.351+.875*v+(.042*flute+.093*cos(a-.69))*(1-v),radius*cos(a)-.045*(1-v)]
  },(x,y,_,v)=>v<.06?jade:satin(x,y))
  r.coat(skirtStart,'cloth')
  const {shoulder,edge,corner}=hood(r)
  let last=0,turn=0,trail=0,flinch=0,peek=0
  r.motion(({t,step,run,air,action,charge,talk})=>{
    const dt=t-last
    last=t
    // The hem makes its own draft. First a sideways glance, then an
    // abrupt double take. Hold the stare while the corner falls back.
    const beat=t%4.8, idle=(1-run)*(1-air)*(1-charge)*(1-action)
    const gust=smooth(.48,.77,beat)*smooth(1.25,.86,beat)*idle
    peek=smooth(.72,.8,beat)*smooth(1.83,1.46,beat)*idle
    flinch=max(action,smooth(.92,1,beat)*smooth(1.62,1.28,beat)*idle)
    const flow=.068*sin(1.9*t)+.14*run*sin(step)+.37*action+.091*talk
    const twist=r.body.rotation.y+.37*r.head.rotation.y
    turn=mix(turn,twist,decay(11,dt))
    trail=mix(trail,turn,decay(6,dt))
    skirt.rotation.set(.091*run+.164*air,flow+.54*(trail-twist),.042*run*cos(step))
    shoulder.rotation.set(.107*run,.082*sin(2*t-.74)+.66*(turn-twist)-.19*action,.071*run*sin(step))
    edge.rotation.set(.28*air+.17*run+.32*gust,.82*(trail-turn)+.061*sin(2*t-1.37),
      -.29*action-.41*gust+.14*run*sin(step-.68))
    const flare=1+.15*action+.089*air-.069*charge
    shoulder.scale.set(flare,1-.14*action,flare)
    corner.rotation.set(-.35*run-.44*air+.13*sin(2*t),.22*run*sin(step),-.46*gust+.36*flinch+.17*run*cos(step))
    r.head.rotation.z+=.056*talk-.092*charge-.15*flinch
    r.head.rotation.x+=.105*peek-.21*flinch
    r.head.rotation.y-=.21*peek
  })

  for(const s of sides){
    const x=.196*s,y=1.56,z=.423
    const eyeStart=r.positions.length
    const lid=r.joint('blink.'+s,[x,y,z])
    lid.rotation.y=s*.16
    r.oval([x,y,z],[.128,.081,.031],ink,undefined,16)
    r.oval([x,y,z+.009],[.113,.067,.032],0xfffef2,undefined,16)
    const gaze=r.joint('gaze.'+s,[x,y,z+.04],lid)
    r.oval([x,y,z+.04],[.036,.04,.012],ink)
    const brow=r.joint('brow.'+s,[x,y+.079,z+.029])
    const level=lid.position.y
    r.oval([x,y+.079,z+.029],[.139,.014,.015],ink,[0,s*.16,0])
    r.coat(eyeStart,'ink')
    r.motion(({t,talk,charge,glance})=>{
      const blink=smooth(.016,.116,abs(t%3.98-2.65))
      const open=.8+.08*s-.36*charge+.13*talk+(.79-.08*s)*flinch
      lid.scale.y=.06+open*max(blink,flinch)
      gaze.position.x=-.046*peek+.021*glance-.011*s
      gaze.position.y=-.013*peek
      gaze.scale.set(1-.26*flinch,1-.48*flinch,1)
      brow.position.y=level+(.066+.027*flinch)*lid.scale.y
      brow.rotation.z=s*(.31*charge-.12*flinch)
    })
  }
  const mouth=r.joint('mouth',[0,1.415,.437])
  r.oval([0,1.415,.437],[.112,.014,.019],ink)
  r.motion(({talk,charge})=>{
    mouth.scale.set(1-.68*flinch-.27*talk+.15*charge,1+3.45*flinch+2.7*talk,1)
  })

  for(const s of sides){
    const hand=r.arm(s,[s*.381,1.183,.038],[s*.616,.814,.237],.113,ivory,deep)
    const elbow=hand.parent!, arm=elbow.parent!
    r.oval([s*.581,.893,.202],[.122,.087,.124],jade,[-.5,0,s*.54])
    r.oval([s*.57,.831,.317],[.066,.076,.056],deep)
    const x=s*.687,y=.831,z=.342
    const guard=r.joint('barrier.'+s,[x,y,z],hand)
    // Each guard is a folded teardrop with a rolled edge and a dark
    // reverse. The two leaves open out from the wrist on release.
    const shield=r.positions.length
    r.rings(16,24,(v,_,a)=>{
      const radius=sin(PI*v), k=radius*cos(a)
      return [x+.168*radius*sin(a)*(1-.38*k)+s*.047*k*k,
        y+.249*k+.036*k*k,z+.068*cos(PI*v)+.041*k*k]
    },(_,__,___,v,u)=>v>.59?deep:v>.51?jade:v>.43?ivory:
      abs(sin(TAU*u))<.11?foam:0x33cbb0)
    r.coat(shield,'enamel')
    r.prop(shield)
    r.motion(({t,step,run,air,glide,charge,action,talk,punch})=>{
      const reach=action*(s*punch<0?.53:1)
      const wave=sin(2.1*t+s*.47)
      arm.rotation.set(-.21-.19*s+.34*s*run*cos(step)-.74*reach+.21*charge-.21*talk-.33*flinch,
        -s*(.19*charge+.071*wave),s*(.15+.14*s+.081*wave+.32*air+.52*glide+.31*reach+.42*flinch))
      elbow.rotation.x=-.17-.16*s-.25*talk-.23*charge-.13*run
      hand.rotation.set(-.74*(arm.rotation.x+elbow.rotation.x),s*(.21*charge-.146*reach),
        s*(.15*sin(2.1*t-.48)-.26*charge+.33*reach))
      guard.rotation.set(-.21-.15*action,s*(.69+.22*run-.59*action),s*(.35+.11*wave-.46*action))
      const spread=1+.72*action+.27*glide-.22*charge
      guard.scale.set(spread,spread,1+.41*charge)
    })
  }
  return r.finish(.46)
}
