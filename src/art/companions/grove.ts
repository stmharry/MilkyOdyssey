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
function skate(r:Rig,s:number,petrol:number,aqua:number) {
  const x=s*.274, z=.052, start=r.positions.length
  const leg=r.joint('leg.'+s,[x,.32,z],r.body.parent!)
  const knee=r.joint('knee.'+s,[x,.22,z],leg)
  r.oval([x,.225,z],[.101,.142,.094],gold,undefined,10)
  const boot=r.joint('boot.'+s,[x,.115,z],knee)
  r.oval([x,.126,z],[.125,.086,.196],petrol)
  r.oval([x,.141,z+.124],[.114,.052,.086],aqua)
  for(const d of sides){
    const axle:Point=[x,.054,z+d*.106]
    r.pillar(axle,.054,.054,.168,ink,12,[0,0,PI/2])
    r.pillar(axle,.023,.023,.184,gold,8,[0,0,PI/2])
  }
  r.coat(start,'leather')
  r.motion(({step,run,air,charge,climb})=>{
    // Glide on both wheels through the push. Recover on a short outside arc.
    const lift=max(0,s*sin(step))*run, tuck=sin(r.body.parent!.rotation.x*.5)
    leg.position.set(x+s*(.085*lift+.042*charge-.088*tuck),
      .32+.057*lift+.134*air+.172*tuck,z-s*.094*run*cos(step)+.081*s*air)
    boot.rotation.set(.146*lift+.26*air,s*(.074+.24*lift),-.13*s*lift)
    if(climb!==undefined){
      leg.position.y+=.092*(1+s*cos(climb))
      leg.position.z+=.122*s*sin(climb)
    }
  })
  r.at(r.body)
}

export function beanArt():Actor {
  const r=new Rig('bean',.42)
  const petrol=0x133950, aqua=0x2ac8b8, orange=0xff7431, lemon=0xffeb73
  const model=r.body.parent!
  let listen=0
  r.motion(({t,step,run,air,action,charge,climb})=>{
    const phase=model.rotation.x
    // Ease off the line, whip over the crown, then coast onto the skates.
    // The rig samples ground support after this callback.
    model.rotation.x=phase-.61*sin(phase)
    const tuck=sin(phase*.5)
    listen=smooth(.63,.94,sin(1.73*t))*(1-run)*(1-air)*(1-charge)*(1-action)
    r.body.position.x=-.057*run*sin(step)
    r.body.position.y=max(.329,r.body.position.y+.071*charge-.126*run*sin(step)**2+.036*tuck)
    if(climb===undefined)r.body.rotation.x-=.139*listen+.065*run+.129*charge+.11*sin(phase)
    r.body.rotation.z+=.072*listen+.122*run*sin(step)+.21*tuck
  })
  for(const s of sides)skate(r,s,petrol,aqua)

  // Two unequal lobes pinch into a small saddle above the nose. Evaluate
  // the very same surface on the tread, including at the dent in the crown.
  function bean(x:number,h:number,z:number,lift=0):Point {
    const seam=exp(-14*x*x)
    return [x*(.788-.05*h+lift),.797+h*(.687+lift-.058*seam*h*h)+.047*x,z*(.682+lift-.021*h)]
  }
  const skin=r.positions.length
  r.rings(26,40,(v,_,a)=>{
    const b=PI*(v-.5)
    return bean(cos(b)*sin(a),sin(b),cos(b)*cos(a))
  },wash(0xe87c23,lemon,.15,1.206))
  r.coat(skin,'shell')
  const tread=r.positions.length, cols=12, rows=32
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=1-2*i/cols, edge=abs(u)
    const a=-1.03+3.07*j/rows-.16*edge
    const b=u*(.254+.034*cos(a*2))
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
    const {lid,brow,rest,gaze}=eye(r,s,[s*.29,.946,.619+s*.005],.108,0x57d9ad,-.24,.353)
    r.oval([s*.396,.811,.588],[.078,.025,.016],orange,[0,s*.49,s*.16])
    r.motion(({run,action,charge,talk})=>{
      const focus=.21*run+.34*charge+.13*action
      lid.scale.y*=1.04-focus+.11*listen+.08*talk
      gaze.position.set(.016*listen+.018*sin(r.body.rotation.y)-s*.005,.013*listen-.009*charge,0)
      const lift=.164+.021*listen*(1+s)-.075*focus
      brow.position.set(rest.x-s*.009,rest.y+lift,rest.z-.075+.005*s-.61*(lift-.164))
      brow.rotation.set(-.53,s*.4,s*(-.11+focus-.17*listen),'YXZ')
    })
    const hand=r.arm(s,[s*.659,.703,.016],[s*.708,.531,.18],.106,gold,petrol)
    r.oval([s*.672,.555,.267],[.068,.068,.057],aqua)
    const arm=hand.parent!.parent!, restX=hand.position.x
    const hub=r.positions.length, cx=s*.756
    const wheel=r.joint('hub.'+s,[cx,.543,.156],hand)
    r.oval([cx,.543,.156],[.083,.167,.167],petrol,undefined,16)
    r.ring([cx+s*.053,.543,.156],.129,.021,orange,[0,PI/2,0],16)
    r.oval([cx+s*.082,.543,.156],[.023,.052,.052],lemon)
    for(let i=0;i<3;i++) {
      const a=TAU*i/3
      r.beam([cx+s*.079,.543,.156],[cx+s*.063,.543+.113*sin(a),.156+.113*cos(a)],.019,aqua)
    }
    r.coat(hub,'enamel')
    r.prop(hub)
    r.motion(({step,run,action,charge})=>{
      const tuck=sin(model.rotation.x*.5)
      arm.rotation.x-=s*.46*run*cos(step)
      wheel.rotation.x=step+TAU*action-.71*charge+model.rotation.x
      wheel.scale.setScalar(1+.13*charge)
      hand.rotation.z=s*(.09+.28*run-.24*charge)
      hand.position.x=restX-s*.064*tuck
    })
  }
  r.at(r.body)
  const cheek=r.bind!(0,0)[0]
  const smile=r.joint('mouth',[0,.771,.683])
  const jaw=r.bind!(0,0)[0]
  let lower=0
  r.bind=()=>[cheek,jaw,lower]
  r.rings(12,8,(v,_,a)=>{
    const k=2*v-1,w=.014-.007*k*k
    lower=(.5+.5*sin(a))*(1-k*k)
    return [.12*k,.771+.022*k*k-w*sin(a),.683-.01*k*k+w*cos(a)]
  },petrol)
  const rest=smile.position.y
  r.motion(({talk,charge,action})=>{
    smile.position.y=rest-.079*talk-.026*action
    smile.scale.x=1-.34*charge
  })
  return r.finish(.43)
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
  const start=r.positions.length
  const cream=0xfff8da, biscuit=0xe69b52
  const sections=[
    [.26,.212,.21],[.36,.302,.333],[.393,.326,.368],[.413,.347,.379],
    [.439,.377,.357],[.487,.424,.298],[.551,.474,.15],[.563,.489,.018],
    [.55,.479,-.119],[.488,.43,-.245],[.407,.362,-.337],[.32,.289,-.394],
    [.224,.211,-.429],[.12,.113,-.452],[0,0,-.461],
  ]
  let fold=0
  r.rings(sections.length-1,48,(v,_,a)=>{
    const [w,h,z]=sections[Math.round(v*(sections.length-1))]
    const drape=smooth(.23,.54,v)
    const taper=w/.563, high=max(0,cos(a))*taper, low=max(0,-cos(a))*taper
    const x=w*sin(a)-.153*high*high*drape+.068*low*drape
    const y=1.625+h*cos(a)+.083*high**5*drape-.066*low*sin(a+.51)
    // Offset the raised edge from its valley. Project onto the sheet so
    // these long creases run across the back instead of meeting at a hub.
    const u=x+.39*(y-1.641)+.052*sin(6*y)
    fold=.073*exp(-106*(u-.085)**2)-.041*exp(-184*(u+.049)**2)
      +.032*exp(-158*(u+.287)**2)
    const pleat=.022*sin(5*a+.87)+.017*cos(3*a-.11)
    return [x+.72*pleat*sin(a)*(1-drape),
      y+pleat*cos(a)*(1-drape)+.52*fold*high*drape,
      z+.76*pleat*(1-drape)-fold*drape]
  },(_,__,___,v)=>v<.1?biscuit:v<.16?ivory:v<.23?cream:
    fold<-.016?0xffdc9b:fold>.038?0xfffee9:cream)
  r.coat(start,'cloth')
}

/** The free edge overlaps the first panel by a sixth of a turn.
 * Double back along the inner surface for a warm lining and rolled lip. */
function mantle(r:Rig) {
  r.at(r.body)
  const base=r.bind!(0,0)[0]
  const shoulder=r.joint('mantle',[0,1.205,0],r.body)
  const middle=r.bind!(0,0)[0]
  const edge=r.joint('selvedge',[0,1.119,0],shoulder)
  const hem=r.bind!(0,0)[0]
  const start=r.positions.length
  const lining=wash(0xffb465,0xfff5cf,.62,.52)
  let inside=false, seam=0, trailing=0
  r.bind=(_,v)=>v>.53?[middle,base,smooth(.53,1,v)]:[middle,hem,trailing*smooth(.53,.04,v)]
  r.rings(12,88,(v,u)=>{
    inside=u>.5
    const f=1-abs(2*u-1), drop=1-v
    seam=Math.min(f,1-f)
    const a=-.89+(TAU+1.137)*f+.68*v
    const wrinkle=.044*sin(4*a+.6*v)+.028*cos(6*a-1.4*v)
    const point=(.5+.5*cos(a-3.51))**4
    trailing=.39+.61*point
    const end=.898+.148*cos(a)-.202*point-.163*f**6+.056*sin(3*a+.43)
    const thickness=.035*smooth(0,.115,v)*smooth(0,.05,seam)
    const radius=.332+(.176+wrinkle)*drop**1.6+.099*f
      +(inside?-thickness:thickness)+.026*exp(-310*(1-f)**2)
    return [radius*sin(a),mix(end,1.264,v),radius*cos(a)-.066*drop]
  },(x,y,_,v)=>v<.06||seam<.009?0xff8759:inside?0xe89b57:seam<.047?ivory:lining(x,y))
  r.coat(start,'cloth')
  return {shoulder,edge}
}

export function veilArt():Actor {
  const r=new Rig('veil',.525,1.254)
  const deep=0x164160, jade=0x13af9c, foam=0x9cfff0, coral=0xff8057
  r.feet(.207,.551,jade,deep,.132)
  r.oval([0,1.082,0],[.292,.283,.26],ivory,undefined,16)

  const skirt=r.joint('sweep',[0,1.198,0],r.body)
  const satin=wash(deep,jade,.29,.72), skirtStart=r.positions.length
  r.rings(14,40,(v,_,a)=>{
    const flute=cos(6*a+1.88*v+.61*sin(a))
    const radius=.279+(.257+.056*flute)*(1-v)**2
    return [radius*sin(a),.351+.875*v+(.042*flute+.093*cos(a-.69))*(1-v),radius*cos(a)-.045*(1-v)]
  },(x,y,_,v)=>v<.06?jade:v<.13?foam:satin(x,y))
  r.coat(skirtStart,'cloth')
  const {shoulder,edge}=mantle(r)
  let last=0,turn=0,trail=0
  r.motion(({t,step,run,air,action,charge,talk})=>{
    const dt=t-last
    last=t
    const flow=.068*sin(1.9*t)+.14*run*sin(step)+.37*action+.091*talk
    const twist=r.body.rotation.y+.37*r.head.rotation.y
    // Keep two successive responses to yaw, so the loose fold catches
    // up after the shoulder. Integrate in seconds at either detail level.
    turn=mix(turn,twist,decay(11,dt))
    trail=mix(trail,turn,decay(6,dt))
    skirt.rotation.set(.091*run+.164*air,flow+.54*(trail-twist),.042*run*cos(step))
    shoulder.rotation.set(.107*run,.082*sin(2*t-.74)+.66*(turn-twist)-.19*action,.071*run*sin(step))
    edge.rotation.set(.172*air+.08*run,.82*(trail-turn)+.061*sin(2*t-1.37),-.175*action)
    const flare=1+.15*action+.089*air-.069*charge
    shoulder.scale.set(flare,1-.14*action,flare)
    r.head.rotation.z+=.056*talk-.092*charge
  })
  r.at(r.body)
  r.oval([0,1.219,.01],[.464,.116,.429],deep,undefined,20)
  r.oval([0,1.256,.01],[.459,.088,.439],jade,undefined,20)
  r.rock([.124,1.185,.442],[.089,.138,.047],gold,[0,.28,-.24])
  r.rock([.129,1.194,.476],[.056,.095,.037],foam,[0,.28,-.24])

  r.at(r.head)
  hood(r)
  r.oval([0,1.594,.212],[.393,.342,.212],wash(0xffa151,0xffde83,1.32,.46),undefined,28)
  for(const s of sides){
    const {lid,brow,rest,gaze}=eye(r,s,[s*.158,1.631,.409],.094,0x329e96,-.091,.266)
    r.oval([s*.244,1.505,.371],[.063,.028,.017],coral,[.13,s*.42,0])
    r.motion(({t,talk,charge,action})=>{
      const guard=.8*charge+.41*action
      const check=smooth(.62,.96,cos(1.41*t))*(1-guard)
      lid.scale.y*=1.21-.29*guard+.071*talk-.1*s*check
      lid.rotation.z=s*(-.11+.25*guard)
      gaze.position.set(-.016*check+.024*sin(r.head.rotation.y),.01*talk-.012*charge,0)
      const up=.146+.016*talk+.023*check*(1-s)-.021*guard
      brow.position.set(rest.x-s*.016,rest.y+up,rest.z-.031-.44*(up-.146))
      brow.rotation.set(-.38,s*.31,s*(-.175+.49*guard-.083*check),'YXZ')
    })
  }
  r.mouth(1.476,.414,.068,deep)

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
      arm.rotation.set(-.21-.19*s+.34*s*run*cos(step)-.74*reach+.21*charge-.21*talk,
        -s*(.19*charge+.071*wave),s*(.15+.14*s+.081*wave+.32*air+.52*glide+.31*reach))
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
