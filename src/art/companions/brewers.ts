import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import type { Point } from '../mesh.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const {PI,sin,cos,max}=Math

// Tapered strokes follow the curve of the face, including at the temples.
function arc(r:Rig,[x,y,z]:Point,width:number,thickness:number,rise:number,slope:number,color:number) {
  r.rings(10,8,(v,_,a)=>{
    const k=2*v-1, d=thickness*Math.sqrt(1-k*k)
    return [x+width*k,y+rise*k*k-d*sin(a),z-slope*k-width*width*k*k+d*cos(a)]
  },color)
}

// The boot travels in model space. Blend two segments of stocking into it
// so we can roll off the toe without pulling the supporting foot off the floor.
function stepBoot(r:Rig,s:number,careful:boolean,stocking:number,shoe:number) {
  const x=s*(careful?.179:.202), h=careful?.097:.123, hip=careful?.385:.516
  const leg=r.joint('leg.'+s,[x,hip,0],r.body.parent!)
  const upper=r.bind!(0,0)[0]
  const knee=r.joint('knee.'+s,[x,.29,0],leg)
  const lower=r.bind!(0,0)[0]
  const foot=r.joint('boot.'+s,[x,h,0],knee)
  const boot=r.bind!(0,0)[0]
  r.bind=y=>y<.29?[boot,lower,smooth(h,.29,y)]:[lower,upper,smooth(.29,hip,y)]
  r.lathe([[h,.077,.078,0,x],[.29,.092,.097,0,x],[hip,.106,.109,0,x],
    [hip+.056,.041,.046,0,x]],stocking,12)
  r.at(foot)
  const start=r.positions.length
  r.oval([x,h,.054],[h*1.14,h,h*1.67],shoe,[0,s*.19,0],16)
  r.pillar([x,h*1.57,0],h*1.01,h*1.065,h*.45,shoe,12)
  r.coat(start,'leather')
  r.motion(({run,step,air,charge})=>{
    const lift=max(0,-s*sin(step))*run, reach=s*cos(step)*run
    const forward=reach*(careful?.154:.344)+air*(s*.218+.035)
    const up=lift*(careful?.074:.159)+air*(.116-.032*s)
    const bend=(careful?.038:.092)*lift+.072*charge+.088*air
    knee.position.set(0,.29-hip+.5*up,.5*forward+bend)
    foot.position.set(0,h-.29+.5*up,.5*forward-bend)
    foot.rotation.x=(careful?.29:.64)*lift*(-reach+.26)+.4*air
    foot.rotation.y=s*(.13*charge+(careful?.17:.05)*lift)
  })
  r.at(r.body)
}

function mortar(r:Rig,mint:number,jade:number,plum:number) {
  const x=.704,y=.59,z=.548
  const shoulder:Point=[.331,.964,.027], crook:Point=[.583,.482,.179]
  const sleeve=r.positions.length
  const arm=r.joint('arm.1',shoulder,r.body)
  r.beam(shoulder,crook,.144,mint,.105,12)
  const elbow=r.joint('elbow.1',crook,arm)
  r.oval(crook,[.108,.113,.112],mint)
  r.beam(crook,[x,y,z],.11,mint,.086,12)
  r.beam([.659,.551,.411],[.683,.571,.482],.113,jade,.118,12)
  r.coat(sleeve,'cloth')
  const hand=r.joint('hand.1',[x,y,z],elbow)
  r.oval([x,y,z],[.144,.084,.133],plum)
  r.oval([x-.107,y+.045,z+.034],[.051,.052,.082],plum)
  r.motion(({t,run,step,charge,action,air})=>{
    const pulse=run*cos(2*step)
    arm.rotation.set(.032*sin(t*3)-.03*pulse+.1*charge,.225*action,.067*air)
    elbow.rotation.x=-.09*run-.294*charge-.065*action
    // Counter-rotate at the palm. Even turning into a swing, the liquid
    // stays level and the flasks remain below the eyes.
    hand.quaternion.copy(r.body.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion).invert()
  })

  const tray=r.positions.length
  r.lathe([[.652,.052,.052,z,x],[.697,.161,.161,z,x],[.781,.257,.257,z,x],
    [.813,.269,.269,z,x],[.818,.226,.226,z,x],[.776,.202,.202,z,x],[.765,.004,.004,z,x]],
    wash(jade,0x73ebc8,.692,.127),20)
  r.coat(tray,'enamel')
  const rim=r.positions.length
  r.ring([x,.812,z],.251,.019,gold,[PI/2,0,0],20)
  r.coat(rim,'brass')
  r.pillar([x,.788,z],.21,.218,.016,0xacfde1,18)
  for(const k of sides) {
    const cx=x+k*.117, color=k>0?0xff5126:0x00cfff
    const mote=r.joint('essence.'+k,[x,.793,z],hand)
    const glass=r.positions.length
    r.lathe([[.792,.022,.022,z,cx],[.822,.076,.076,z,cx],[.904,.084,.084,z,cx],
      [.973,.043,.043,z,cx],[1.01,.042,.042,z,cx],[1.023,.052,.052,z,cx],
      [1.033,.004,.004,z,cx]],wash(color,k>0?0xff9b53:0x8defff,.896,.128),12)
    r.oval([cx-.03,.918,z+.07],[.016,.026,.011],ivory,undefined,8)
    r.coat(glass,'glass')
    r.pillar([cx,1.047,z],.031,.039,.042,leather,10)
    r.motion(({t,charge,action})=>{
      mote.rotation.y=.43*sin(t*2.4)+charge*1.19+action*PI
      mote.position.y=.793-y+.012*(1+sin(t*4+k))+.066*action
      mote.rotation.z=k*.14*action
    })
  }
  r.prop(tray)
}

/** A travelling herbalist with an underhand carry and a flying step. */
export function soyArt():Actor {
  const r=new Rig('soy',.531,1.134)
  const jade=0x146163, mint=0x51cfac, honey=0xffbd53, plum=0x381d37, berry=0x763749
  for(const s of sides) stepBoot(r,s,false,honey,plum)
  r.motion(({run,step,action})=>{
    r.body.position.x=-.046+.033*run*sin(step)
    r.body.rotation.z+=.058-.045*action
    r.body.rotation.y*=.59
    r.head.rotation.z-=.041+.057*run*sin(step-.32)
    r.head.rotation.x-=.055*action
  })
  // Flared wrap coat, pale apron and a knotted sash at the small of the back.
  const coat=r.positions.length
  r.lathe([[.319,.01],[.366,.438,.379],[.43,.472,.406],[.747,.391,.354],
    [.98,.36,.303],[1.11,.277,.235],[1.169,.17]],wash(jade,mint,.442,.632),24)
  r.motif(coat,ivory,(x,y,z)=>max(.094-z,Math.abs(x)-.212+.118*(y-.55),.401-y))
  r.lathe([[.592,.401,.365],[.623,.445,.401],[.727,.421,.375],[.742,.372,.322]],jade,22)
  r.oval([0,1.113,0],[.343,.093,.31],jade)
  for(const s of sides) {
    r.oval([s*.124,.716,-.397],[.154,.091,.063],mint,[0,0,s*.34])
    r.oval([s*.099,.54,-.409],[.068,.16,.041],mint,[0,0,s*.47],10)
    r.oval([s*.312,.954,.016],[.147,.161,.169],jade)
  }
  r.coat(coat,'cloth')
  const clasp=r.positions.length
  r.oval([0,.675,-.451],[.073,.074,.055],gold)
  r.oval([0,.673,.387],[.099,.092,.032],gold)
  r.coat(clasp,'brass')
  for(const s of sides) r.oval([s*.029,.674,.417],[.026,.05,.013],jade,[0,0,-s*.59],8)
  r.pillar([0,1.161,0],.177,.192,.182,honey,16)
  const free=r.arm(-1,[-.335,.965,.03],[-.544,.551,.132],.111,mint,plum)
  const shoulder=free.parent!.parent!
  r.oval([-.482,.592,.195],[.058,.074,.054],plum,undefined,10)
  r.motion(({run,step,action})=>{
    const swing=-.36*run*cos(step)*(1-action)
    shoulder.rotation.x+=swing
    free.rotation.x-=swing
  })
  mortar(r,mint,jade,plum)
  r.at(r.head)
  r.oval([0,1.487,.048],[.427,.383,.372],wash(0xfa963e,0xffdb75,1.12,.452),undefined,24)

  // Fluted, turned-under hem and an off-centre crown. Hold the nape
  // together while the longer lock on the pin side trails the head.
  const hair=r.positions.length
  const bob=r.joint('bob',[0,1.769,-.035])
  const sections=[
    [1.207,.032,.032,-.214],[1.197,.409,.237,-.183],[1.23,.463,.263,-.169],
    [1.332,.484,.309,-.145],[1.511,.478,.373,-.099],[1.679,.455,.393,-.056],
    [1.81,.379,.335,-.044],[1.904,.266,.257,-.036],[1.95,.15,.156,-.034],[1.966,.001,.001,-.033],
  ]
  r.rings(sections.length-1,36,(v,_,a)=>{
    const [y,rx,rz,z]=sections[Math.round(v*(sections.length-1))]
    const wave=(1-v)**2, lock=cos(9*a+1.6*v)
    const flare=1+wave*.054*lock
    return [rx*sin(a)*flare+.063*v**3,y+wave*(.048*sin(a)-.024*lock),z+rz*cos(a)*flare]
  },wash(plum,berry,1.39,.576))
  for(const s of sides) {
    r.lathe([[1.265+.059*s,.004,.006,.196,s*.401],[1.35+.058*s,.057,.064,.207,s*.364],
      [1.587,.086,.079,.215,s*.355],[1.751,.103,.086,.209,s*.283],
      [1.875,.089,.076,.178,s*.156],[1.931,.008,.007,.104,.051]],plum,14)
  }
  r.lathe([[1.629,.004,.002,.239,-.339],[1.705,.119,.059,.303,-.229],
    [1.795,.178,.082,.296,-.103],[1.878,.135,.081,.22,.011],
    [1.93,.015,.022,.13,.076]],wash(0x57243c,0x9c4954,1.66,.192),18)
  r.coat(hair,'fur')
  for(const s of sides) r.oval([-.161+s*.066,1.487,-.449-s*.018],
    [.089,.036,.026],mint,[0,.31,s*.494],10)
  r.oval([-.161,1.448,-.462],[.044,.053,.029],gold,undefined,10)
  r.motion(({run,step,t,action})=>{
    bob.rotation.z=.024*sin(t*2)+.083*run*sin(step-.74)+.06*action
    bob.rotation.x=.043*run*cos(2*step)
  })
  r.at(r.head)
  for(const s of sides) {
    r.oval([s*.414,1.421,.107],[.095,.103,.084],honey)
    r.oval([s*.459,1.418,.163],[.042,.053,.029],0xf28341,[0,s*.52,0],10)
    r.oval([s*.448,1.331,.158],[.036,.059,.036],gold)
    r.oval([s*.251,1.357,.329],[.064,.033,.024],0xec794c,[.24,s*.62,0],10)
    const brow=r.joint('brow.'+s,[s*.165,1.621,.365])
    arc(r,[s*.165,1.621,.365],.081,.019,-.023,s*.028,plum)
    let last=-1
    r.motion(({t,talk,charge,action})=>{
      if(action>.48)last=t
      const lift=smooth(0,.12,t-last)*smooth(.42,.14,t-last)
      const raise=(s>0?.028:.009)*(lift+talk)+s*.009-.021*charge
      brow.position.y=.487+raise
      brow.position.z=.365-.45*raise
      brow.rotation.z=s*(.31*charge-.12*talk)
    })
    r.at(r.head)
  }
  const eyes=r.positions.length
  r.eyes(.17,1.485,.38,.108,ivory,.13,1.07)
  r.coat(eyes,'glass')
  const jaw=r.joint('mouth',[0,1.327,.387])
  arc(r,[0,1.327,.387],.089,.039,.023,0,plum)
  r.oval([0,1.309,.417],[.044,.014,.009],0xff8167,undefined,10)
  r.motion(({talk,action,charge})=>{jaw.scale.y=.79+.82*talk+.24*action-.36*charge})
  const pin=r.joint('sprig',[-.35,1.74,.209])
  r.beam([-.285,1.678,.238],[-.514,1.936,.008],.019,gold)
  for(const s of sides) r.oval([-.426+s*.091,1.925,.102],[.074,.155,.053],
    s<0?jade:mint,[0,0,-s*.653])
  r.oval([-.386,1.763,.232],[.091,.087,.069],gold)
  r.oval([-.394,1.771,.286],[.056,.056,.043],mint)
  r.motion(({t,run,step,action})=>{
    pin.rotation.z=.087*sin(t*3)+.26*run*cos(step)+.32*action
  })
  return r.finish(.52)
}

/** A stage magician. The clasp breaks into a pair of dancing cups. */
export function teaArt():Actor {
  const r=new Rig('tea',.55)
  const aubergine=0x401c43, berry=0xa1295a, amber=0xffbb39, tea=0x853d20
  r.feet(.206,.536,amber,aubergine,.149)
  // The ivory lip rises at the handle and turns back into the bowl. Leave
  // a narrow dark meniscus at the edge, even on the low side of the roll.
  const bowl=r.positions.length
  r.lathe([[.305,.012],[.349,.321],[.515,.449],[.733,.46],[1.37,.516],
    [1.563,.553],[1.623,.57],[1.633,.493],[1.531,.476],[1.497,.005]],
    wash(0xc55226,0xffdc64,.711,.898),28)
  const lip=[
    [.533,1.522,amber],[.556,1.544,amber],[.56,1.552,berry],[.571,1.594,berry],
    [.574,1.6,gold],[.59,1.62,ivory],[.601,1.656,ivory],[.587,1.686,0xfff9df],
    [.555,1.703,0xfff9df],[.52,1.698,ivory],[.498,1.677,ivory],[.489,1.632,0xd58e48],
    [.477,1.562,tea],
  ]
  const row=(v:number)=>lip[Math.round(v*(lip.length-1))]
  r.rings(lip.length-1,32,(v,_,a)=>{
    const [radius,y]=row(v)
    return [radius*sin(a),y+(.017*sin(a)-.021*cos(a))*sin(PI*v),radius*cos(a)]
  },(_x,_y,_z,v)=>row(v)[2])
  r.coat(bowl,'enamel')
  const liquid=r.positions.length
  const brew=r.joint('brew',[0,1.64,0])
  r.lathe([[1.63,.497],[1.65,.497],[1.639,.454],[1.637,.003]],wash(tea,0xb45822,1.635,.016),32,1)
  for(const s of sides) {
    r.oval([s*.16,1.641,.016],[.074,.023,.175],s>0?0xb2d844:0x68ac46,[0,s*.84,0],12)
    r.oval([s*.345,1.644,-s*.119],[.041,.018,.072],ivory,[0,-.46,0],8)
  }
  r.coat(liquid,'glass')
  r.motion(({t,action})=>{brew.rotation.y=.68*t+PI*action})
  const steam=r.joint('steam',[-.182,1.641,-.117])
  r.lathe([[1.635,.008,.008,-.117,-.182],[1.778,.057,.05,-.127,-.237],
    [1.923,.069,.053,-.12,-.121],[2.055,.044,.04,-.097,-.199],
    [2.145,.002,.002,-.144,-.128]],wash(0xffc978,0xfff8d8,1.694,.298),10,3)
  r.motion(({t,run,step,action,charge})=>{
    steam.rotation.set(-.48*run,.42*sin(3*t),.16*sin(t*4)+.18*run*cos(step))
    steam.scale.y=.94+.084*sin(3*t)+.22*action-.39*charge
  })
  r.at(r.body)
  const handle=r.positions.length
  r.ring([.508,1.225,-.064],.298,.076,amber,[0,.29,0])
  r.oval([.52,1.511,-.064],[.095,.097,.096],berry)
  r.oval([.469,.929,-.064],[.09,.094,.093],berry)
  r.coat(handle,'enamel')
  const band=r.positions.length
  r.lathe([[.39,.35],[.45,.43],[.64,.476],[.823,.485],[.86,.454]],wash(aubergine,berry,.433,.381),24)
  r.coat(band,'cloth')
  const trim=r.positions.length
  r.pillar([0,.822,0],.49,.489,.042,gold,24)
  // Inlaid harlequin diamonds continue around the back.
  for(let i=0;i<10;i++) {
    const a=i*PI/5
    r.box([.47*sin(a),.649,.47*cos(a)],[.139,.139,.029],i%2?gold:ivory,[0,a,PI/4])
  }
  r.coat(trim,'brass')
  r.motion(({t,talk,run,action,charge,climb})=>{
    const sway=sin(t*3.8)*(.079+.053*talk)*(1-run)
    r.body.rotation.z+=sway-.096*charge+.095*action
    r.body.rotation.y=.59*r.body.rotation.y+.134*cos(t*3.8)*(1-run)
    if(climb===undefined)r.body.rotation.x+=.067+.099*charge+.258*action+.075*talk
  })

  // Withdraw the open lens into the porcelain as the matching arch rises.
  const eye=r.positions.length
  const lid=r.joint('blink.-1',[-.191,1.33,.482])
  r.oval([-.191,1.33,.482],[.119,.14,.062],ivory,[0,-.37,0],14)
  const pupil=r.joint('gaze.-1',[-.182,1.331,.532],lid)
  r.oval([-.182,1.331,.532],[.08,.106,.041],aubergine,[0,-.32,0])
  r.oval([-.204,1.376,.568],[.023,.028,.015],ivory,undefined,8)
  r.coat(eye,'glass')
  const laugh=r.joint('laugh',[-.191,1.365,.484])
  arc(r,[-.191,1.365,.484],.133,.031,-.072,-.052,aubergine)
  r.motion(({t,action,talk})=>{
    const squeeze=max(smooth(.3,.78,action),smooth(.72,.98,talk),smooth(.14,.04,Math.abs(t%3.8-2)))
    lid.scale.set(1-.52*squeeze,1-.98*squeeze,1-.92*squeeze)
    lid.position.z=.482-.105*smooth(.32,.91,squeeze)
    laugh.position.z=.37+.114*smooth(.1,.61,squeeze)
    pupil.position.x=.009+.018*sin(t*3.8)+.039*action
  })
  r.at(r.body)
  arc(r,[.191,1.365,.484],.133,.031,-.072,.052,aubergine)
  for(const s of sides) r.oval([s*.314,1.205,.393],[.071,.031,.024],0xed7233,[0,s*.69,0],10)
  // Lifted corners around a dark hollow. The tongue follows the lower jaw.
  const smile=r.joint('mouth',[0,1.187,.503])
  r.rings(14,12,(v,_,a)=>{
    const k=2*v-1, width=Math.sqrt(1-k*k)
    return [.181*k,1.137+.079*k*k+.014*k-.121*width*sin(a),.497-.034*k*k+.034*width*cos(a)]
  },ink)
  r.oval([.007,1.075,.523],[.093,.039,.017],0xff685c,[0,0,.136])
  r.oval([-.021,1.227,.525],[.106,.025,.014],ivory,[0,0,.085])
  r.motion(({talk,action,charge})=>{
    smile.scale.y=.63+.37*talk+.48*action-.28*charge
    smile.scale.x=.93+.13*action
  })
  for(const s of sides) {
    r.at(r.body)
    // Arms fold around the round cup. Rotate at the elbow to bring the palms together.
    const arm=r.joint('arm.'+s,[s*.407,1.035,.163])
    r.beam([s*.407,1.035,.163],[s*.509,.878,.476],.134,amber,.105,10)
    r.oval([s*.407,1.035,.163],[.133,.137,.142],amber)
    const elbow=r.joint('elbow.'+s,[s*.509,.878,.476],arm)
    r.oval([s*.509,.878,.476],[.111,.111,.111],amber)
    r.beam([s*.509,.878,.476],[s*.128,.871,.661],.106,amber,.082,10)
    r.beam([s*.287,.874,.584],[s*.222,.873,.616],.119,berry,.12,12)
    const hand=r.joint('hand.'+s,[s*.128,.871,.661],elbow)
    r.oval([s*.128,.871,.661],[.131,.11,.108],aubergine)
    r.oval([s*.119,.955,.677],[.068,.058,.069],aubergine,undefined,10)
    r.motion(({t,talk,run,step,charge,action,air})=>{
      const beat=sin(t*3.8)
      const open=(1-charge)*(.14+.09*beat+.44*run+.35*talk+(1.34+.23*s)*action+.72*air)
      arm.rotation.x=.12*s*run*cos(step)-.12*talk+(.14*s-.21)*action
      elbow.rotation.y=s*open
      elbow.rotation.x=.072*s*beat+(.36*s-.19)*action
      hand.rotation.y=-s*.56*open
    })

    // Orbit independently of the bow. The twins fan out before climbing,
    // with the high one passing over the lower hand on the handle side.
    const decoy=r.positions.length
    const x=s*.839
    const double=r.joint('double.'+s,[x,1.12,.04],r.body.parent!)
    r.lathe([[.945,.01,.01,.04,x],[.979,.124,.124,.04,x],[1.239,.18,.18,.04,x],
      [1.274,.165,.165,.04,x],[1.27,.009,.009,.04,x]],wash(berry,aubergine,1,.19),12)
    r.ring([x,1.252,.04],.164,.024,ivory,[PI/2,0,0],12)
    r.ring([x+s*.157,1.131,.04],.077,.021,gold,[0,0,0],10)
    for(const k of sides) r.oval([x+k*.059,1.133,.18],[.027,.043,.023],ivory,undefined,8)
    r.coat(decoy,'enamel')
    r.prop(decoy)
    r.motion(({t,action,charge,run,step})=>{
      const flare=smooth(0,.62,action)
      const aroundHandle=s>0?.122*(1-flare):0
      double.position.set(s*(.921+.41*flare+aroundHandle-.091*charge),
        .646+.065*sin(3.8*t+s)+.079*run*cos(step+s)+(.804+.123*s)*action,
        -.216+.673*action-.108*charge)
      double.scale.setScalar(.71+.39*action-.25*charge)
      double.rotation.z=-s*(.17*sin(3.8*t+s)+.29*action)
    })
  }
  return r.finish(.33)
}

/** A little pear-shaped spring keeper. The flask rides low in a sling. */
export function bottleArt():Actor {
  const r=new Rig('bottle',.575)
  const blue=0x20578a, deep=0x152e55, aqua=0x38cebf, coral=0xf34447, milk=0xfff7dd
  for(const s of sides) stepBoot(r,s,true,blue,deep)
  r.motion(({run,step})=>{
    // Transfer weight onto the planted side and keep the head quiet.
    const shift=run*sin(step)
    r.body.position.x=.061*shift
    r.body.position.y-=.083*shift*sin(step)
    r.body.rotation.z-=.127*shift
    r.body.rotation.x-=.104*run
  })
  const skin=r.positions.length
  r.lathe([[.172,.001],[.195,.267,.256],[.267,.428,.395],[.411,.542,.49],
    [.581,.567,.517],[.77,.534,.494,.004],[1.069,.409,.411,.026],
    [1.296,.349,.353,.054],[1.482,.322,.327,.069],[1.631,.275,.276,.073],
    [1.738,.174,.181,.071],[1.778,.089,.093,.065],[1.791,.001,.001,.064]],
    wash(0xf09a47,0xffe482,.19,1.16),32)
  r.motif(skin,milk,(x,y,z)=>max(.088-z,Math.hypot(x/(.4-.11*(y-.55)),(y-.631)/.412)-1))
  r.coat(skin,'shell')

  // A narrow kerchief follows the taper, dipping into the heart at front.
  const scarf=r.positions.length
  const folds=[[.409,0,blue],[.457,.09,blue],[.46,.33,blue],[.441,.47,blue],
    [.451,.54,aqua],[.432,.91,aqua],[.392,1,aqua]]
  r.rings(folds.length-1,32,(v,_,a)=>{
    const [rad,h]=folds[Math.round(v*(folds.length-1))]
    const dip=max(0,cos(a))**4*(.124-.044*h)
    const radius=rad+.39*dip
    return [radius*sin(a),1.021+.113*h-dip,.023+radius*cos(a)]
  },(_x,_y,_z,v)=>folds[Math.round(v*(folds.length-1))][2])
  r.coat(scarf,'cloth')
  const pack=r.positions.length
  r.oval([.163,.624,-.467],[.212,.201,.085],deep,[0,0,-.183],16)
  r.beam([.123,1.04,-.382],[.189,.666,-.511],.045,blue,.051,10)
  r.coat(pack,'leather')
  const flask=r.joint('flask',[.161,.821,-.491])
  const bottle=r.positions.length
  r.lathe([[.392,.009,.011,-.543,.161],[.451,.118,.084,-.543,.161],
    [.576,.151,.106,-.543,.161],[.679,.112,.083,-.543,.161],
    [.757,.062,.058,-.543,.161],[.789,.063,.057,-.543,.161]],
    wash(0x12babe,milk,.491,.184),16)
  r.coat(bottle,'glass')
  r.pillar([.161,.78,-.543],.086,.084,.043,gold,14)
  r.pillar([.161,.829,-.543],.057,.067,.069,leather,12)
  r.oval([.161,.575,-.649],[.082,.079,.019],blue)
  r.rock([.161,.575,-.669],[.041,.061,.017],milk)
  r.prop(pack)
  r.motion(({t,step,run,air,action})=>{
    flask.rotation.z=.103+.04*sin(3*t)+.181*run*cos(step-.4)+.129*air
    flask.scale.setScalar(1+.073*action)
  })

  const eyes=r.positions.length
  r.eyes(.145,1.44,.364,.084,blue,-.048,1.22)
  r.coat(eyes,'glass')
  for(const s of sides) {
    r.at(r.body)
    r.oval([s*.235,1.329,.306],[.053,.028,.019],0xf58451,[0,s*.732,0],10)
    const brow=r.joint('brow.'+s,[s*.141,1.579,.341])
    arc(r,[s*.141,1.579,.341],.066,.015,-.016,s*.031,deep)
    r.motion(({talk,action,charge,t})=>{
      const raise=.023*action-.022*charge+(.015+.008*s)*talk+.004*sin(t*2.68)
      brow.position.y=1.004+raise
      brow.position.z=.341-.48*raise
      brow.rotation.z=s*(.07+.29*charge-.22*talk)
    })
  }
  r.at(r.body)
  r.oval([0,1.29,.405],[.124,.071,.026],milk)
  arc(r,[0,1.278,.431],.062,.011,.019,0,deep)
  const jaw=r.joint('mouth',[0,1.284,.432])
  r.oval([0,1.273,.432],[.044,.038,.009],deep)
  r.motion(({talk,action})=>{jaw.scale.y=.096+.9*talk+.45*action})
  const curl=r.joint('crest',[0,1.754,.05])
  r.lathe([[1.74,.048,.047,.058],[1.8,.091,.093,.048],[1.909,.088,.079,-.03],
    [1.948,.061,.064,-.149],[1.91,.004,.004,-.239]],aqua,14)
  r.motion(({t,step,run,talk})=>{curl.rotation.x=.19*cos(3*t)+.38*run*cos(2*step)+.27*talk})

  const heart=r.joint('pulse',[0,.928,.504])
  for(const s of sides) r.oval([s*.051,.94,.504],[.081,.124,.052],coral,[0,0,-s*.616])
  r.oval([-.058,.995,.546],[.029,.017,.011],milk,[0,0,.387],8)
  r.motion(({t,charge,action})=>{
    heart.scale.setScalar(1+.13*Math.max(0,sin(t*5))+.21*charge+.41*action)
  })
  for(const s of sides) {
    r.at(r.body)
    // One sleeve blends into the flank above and the mitten below, so
    // the elbow keeps its round silhouette through the healing fan.
    const body=r.bind!(0,0)[0]
    const arm=r.joint('arm.'+s,[s*.368,.998,.088])
    const upper=r.bind!(0,0)[0]
    const elbow=r.joint('elbow.'+s,[s*.498,.728,.159],arm)
    const lower=r.bind!(0,0)[0]
    const hand=r.joint('hand.'+s,[s*.49,.544,.276],elbow)
    const sleeve=r.positions.length
    r.bind=y=>y>.871?[upper,body,smooth(.871,1.063,y)]:[lower,upper,smooth(.649,.799,y)]
    r.lathe([[.497,.024,.035,.291,s*.464],[.568,.098,.101,.259,s*.493],
      [.713,.104,.131,.169,s*.503],[.857,.109,.132,.114,s*.461],
      [.967,.096,.109,.086,s*.387],[1.016,.019,.025,.064,s*.337]],
      wash(deep,blue,.552,.267),16)
    r.oval([s*.472,.888,.146],[.081,.122,.098],aqua,[-.29,0,s*.45])
    r.coat(sleeve,'cloth')
    r.at(hand)
    r.oval([s*.49,.544,.276],[.104,.129,.104],aqua,[-.47,0,0])
    r.oval([s*.48,.577,.362],[.049,.06,.041],milk,undefined,10)
    const water=r.positions.length
    const drop=r.joint('dew.'+s,[s*.49,.51,.276],hand)
    r.oval([s*.49,.316,.276],[.086,.101,.086],milk,undefined,10)
    r.beam([s*.49,.293,.276],[s*.49,.141,.276],.079,aqua,.005,10)
    r.coat(water,'glass')
    r.prop(water)
    r.motion(({t,run,step,air,glide,action,talk,charge})=>{
      arm.rotation.z=s*(.024+.03*sin(t*3)+.27*talk+.29*air+.87*glide+1.45*action)
      arm.rotation.x=.19*run*s*cos(step)-.22*charge-.186*talk
      elbow.rotation.x=-.073-.36*talk-.44*charge
      hand.rotation.z=s*(.78*action+.44*charge)
      drop.scale.setScalar(.001+action*(.98+.15*sin(t*9+s)))
    })
  }
  return r.finish(.5)
}
