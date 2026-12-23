import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, leather, Rig, sides, wash } from './rig.ts'

const {PI,sin,cos}=Math

/** A travelling herbalist. The two reagents circle the mortar, then fuse. */
export function soyArt():Actor {
  const r=new Rig('soy',.531,1.134)
  const jade=0x146163, mint=0x51cfac, honey=0xffbd53, plum=0x381d37, berry=0x763749
  r.feet(.197,.518,honey,plum,.141)
  // Flared wrap coat, pale apron and a knotted sash at the small of the back.
  r.lathe([[.319,.01],[.366,.438,.379],[.43,.472,.406],[.747,.391,.354],
    [.98,.36,.303],[1.11,.277,.235],[1.169,.17]],wash(jade,mint,.442,.632),24)
  r.oval([0,.734,.293],[.27,.373,.113],ivory,[-.19,0,0],18)
  r.lathe([[.592,.431,.393],[.623,.445,.422],[.733,.421,.415],[.757,.389,.364]],jade,22)
  r.oval([0,.679,.412],[.106,.1,.036],gold)
  r.oval([0,.679,.445],[.063,.059,.023],plum)
  r.oval([0,1.113,0],[.343,.093,.31],jade)
  r.pillar([0,1.161,0],.177,.192,.182,honey,16)
  for(const s of sides) {
    r.at(r.body)
    r.oval([s*.124,.716,-.416],[.154,.091,.063],mint,[0,0,s*.34])
    r.oval([s*.099,.54,-.421],[.068,.16,.041],mint,[0,0,s*.47],10)
    r.oval([s*.312,.954,.016],[.147,.161,.169],jade)
    const x=s*.553, y=s>0?.739:.612, z=s>0?.45:.207
    const hand=r.arm(s,[s*.335,.965,.03],[x,y,z],.109,mint,plum)
    r.oval([x-s*.076,y+.049,z+.059],[.054,.069,.057],plum,undefined,10)
    if(s<0) continue

    // Let the wrist roll the dish towards the viewer without tipping it over.
    r.motion(({t,charge,action,air,glide})=>{
      hand.rotation.z=.11*sin(t*3)-.23*charge+.26*action-.45*air-.61*glide
    })
    r.lathe([[.79,.062,.062,z,x],[.828,.157,.157,z,x],[.938,.23,.23,z,x],
      [.986,.243,.243,z,x],[.986,.201,.201,z,x],[.942,.184,.184,z,x],[.937,.006,.006,z,x]],
      wash(jade,0x4caaa2,.837,.154),18)
    r.ring([x,.975,z],.231,.022,gold,[PI/2,0,0],18)
    r.pillar([x,.951,z],.186,.196,.02,0xacfde1,18)
    for(const k of sides) {
      const mote=r.joint('essence.'+k,[x,1.002,z],hand)
      const color=k>0?0xff5126:0x00cfff
      r.oval([x+k*.142,1.117,z],[.082,.102,.082],color,undefined,10)
      r.oval([x+k*.142-.021,1.152,z+.065],[.022,.03,.017],ivory,undefined,8)
      r.rock([x+k*.142,1.251,z],[.041,.064,.042],color)
      r.motion(({t,charge,action})=>{
        mote.rotation.y=2.38*t+charge*3+action*PI
        mote.scale.set(1-.77*charge+.25*action,1+.22*sin(t*5+k)+.95*action,1)
      })
    }
  }
  r.at(r.body)
  r.oval([0,.675,-.477],[.073,.074,.055],gold)

  r.at(r.head)
  r.oval([0,1.488,.04],[.423,.388,.371],wash(0xfa963e,0xffdb75,1.12,.452),undefined,24)
  // The bob wraps around the nape. A diagonal fringe leaves one brow higher.
  r.lathe([[1.184,.04,.032,-.236],[1.211,.452,.255,-.197],[1.316,.458,.31,-.161],
    [1.652,.46,.406,-.067],[1.82,.368,.332,-.048],[1.933,.18,.169,-.042],[1.953,.004]],
    wash(plum,berry,1.34,.581),24)
  for(const s of sides) {
    r.oval([s*.386,1.41,.127],[.094,.104,.066],honey)
    r.oval([s*.403,1.332,.174],[.042,.057,.042],gold)
    r.oval([s*.351,1.562,.203],[.101,.271,.094],plum,[0,s*.51,s*.167])
    r.oval([s*.246,1.353,.307],[.064,.032,.025],0xec794c,[0,s*.57,0],10)
    r.oval([s*.17,1.618+s*.023,.358],[.084,.021,.024],plum,[0,s*.425,-s*.145])
  }
  r.oval([-.155,1.794,.275],[.297,.097,.088],berry,[0,-.33,.391],16)
  r.oval([.255,1.77,.251],[.187,.089,.085],plum,[0,.566,-.6],14)
  r.eyes(.171,1.48,.367,.106,ivory,.13,1.04)
  r.mouth(1.302,.374,.062,plum)
  for(const s of sides) r.oval([-.161+s*.066,1.487,-.449-s*.018],
    [.089,.036,.026],mint,[0,.31,s*.494],10)
  r.oval([-.161,1.448,-.462],[.044,.053,.029],gold,undefined,10)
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
  // Rolled rim with an actual well, visible from the chase camera.
  r.lathe([[.305,.012],[.349,.321],[.515,.449],[.733,.46],[1.37,.516],
    [1.657,.566],[1.713,.56],[1.717,.503],[1.622,.49],[1.477,.457],[1.46,.005]],
    wash(0xc55226,0xffdc64,.711,.898),28)
  r.ring([0,1.692,0],.538,.043,ivory,[PI/2,0,0],28)
  r.pillar([0,1.591,0],.554,.566,.047,berry,28)
  r.pillar([0,1.624,0],.497,.497,.025,tea,28)
  const brew=r.joint('brew',[0,1.637,0])
  for(const s of sides) {
    r.oval([s*.142,1.642,.016],[.074,.021,.182],s>0?0x9fc83e:0x609e4e,[0,s*.84,0],10)
    r.oval([s*.328,1.644,-s*.119],[.041,.018,.072],ivory,[0,-.46,0],8)
  }
  r.motion(({t,action})=>{brew.rotation.y=.68*t+PI*action})
  const steam=r.joint('steam',[-.182,1.637,-.117])
  r.lathe([[1.635,.008,.008,-.117,-.182],[1.778,.057,.05,-.127,-.237],
    [1.923,.069,.053,-.12,-.121],[2.055,.044,.04,-.097,-.199],
    [2.145,.002,.002,-.144,-.128]],wash(0xffc978,0xfff8d8,1.694,.298),10,3)
  r.motion(({t,run,step,action,charge})=>{
    steam.rotation.set(-.48*run,.42*sin(3*t),.16*sin(t*4)+.18*run*cos(step))
    steam.scale.y=.94+.084*sin(3*t)+.22*action-.39*charge
  })
  r.at(r.body)
  r.ring([.508,1.259,-.064],.298,.076,amber,[0,.29,0])
  r.oval([.52,1.545,-.064],[.095,.097,.096],berry)
  r.oval([.469,.963,-.064],[.09,.094,.093],berry)
  r.lathe([[.39,.35],[.45,.43],[.64,.476],[.823,.485],[.86,.454]],wash(aubergine,berry,.433,.381),24)
  r.pillar([0,.822,0],.49,.489,.042,gold,24)
  // Inlaid harlequin diamonds continue around the back.
  for(let i=0;i<10;i++) {
    const a=i*PI/5
    r.box([.47*sin(a),.649,.47*cos(a)],[.139,.139,.029],i%2?gold:ivory,[0,a,PI/4])
  }
  r.motion(({t,talk,run,action,charge})=>{
    const sway=sin(t*3.8)*(.079+.053*talk)*(1-run)
    r.body.rotation.z+=sway-.12*charge+.176*action
    r.body.rotation.y+=.145*cos(t*3.8)*(1-run)
  })
  // A sustained wink punctuated by an occasional squeeze of both eyes.
  const lid=r.joint('blink.-1',[-.191,1.33,.482])
  r.oval([-.191,1.33,.482],[.119,.14,.062],ivory,[0,-.37,0],14)
  const pupil=r.joint('gaze.-1',[-.182,1.331,.532],lid)
  r.oval([-.182,1.331,.532],[.08,.106,.041],aubergine,[0,-.32,0])
  r.oval([-.204,1.376,.568],[.023,.028,.015],ivory,undefined,8)
  r.motion(({t,action})=>{
    lid.scale.y=1-.9*Math.max(0,1-Math.abs(t%3.8-2)/.13)
    pupil.position.x=.009+.018*sin(t*3.8)+.039*action
  })
  r.at(r.body)
  for(const s of sides) r.oval([.198+s*.057,1.326,.481-s*.024],[.089,.032,.029],
    aubergine,[0,.404,-s*.52])
  const smile=r.joint('mouth',[0,1.174,.509])
  r.oval([0,1.147,.509],[.151,.116,.037],ink,[0,0,.136],16)
  r.oval([.007,1.093,.539],[.081,.037,.016],0xff685c,[0,0,.136])
  r.oval([-.024,1.225,.54],[.093,.027,.014],ivory,[0,0,.136])
  r.motion(({talk,action,charge})=>{
    smile.scale.y=.69+.49*talk+.32*action-.4*charge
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
      const open=(1-charge)*(.1+.11*sin(t*3.8)+.44*run+.35*talk+1.3*action+.72*air)
      arm.rotation.x=.12*s*run*cos(step)-.12*talk-.11*action
      elbow.rotation.y=s*open
      hand.rotation.y=-s*.56*open
    })

    // Keep the handle clear at rest. The decoys cut forward around the hands.
    const x=s*.839
    const double=r.joint('double.'+s,[x,1.12,.04])
    const y=double.position.y
    r.lathe([[.945,.01,.01,.04,x],[.979,.124,.124,.04,x],[1.239,.18,.18,.04,x],
      [1.274,.165,.165,.04,x],[1.27,.009,.009,.04,x]],wash(berry,aubergine,1,.19),12)
    r.ring([x,1.252,.04],.164,.024,ivory,[PI/2,0,0],12)
    r.ring([x+s*.157,1.131,.04],.077,.021,gold,[0,0,0],10)
    for(const k of sides) r.oval([x+k*.059,1.133,.18],[.027,.043,.023],ivory,undefined,8)
    r.motion(({t,action,charge,run,step})=>{
      double.position.set(s*(.853+.097*action-.154*charge),
        y-.419+.072*sin(3.8*t+s)+.089*run*cos(step+s)+.677*action,
        -.204+.681*action-.158*charge)
      double.scale.setScalar(.77+.48*action-.29*charge)
      double.rotation.z=-s*(.17*sin(3.8*t+s)+.29*action)
    })
  }
  return r.finish(.33)
}

/** A little pear-shaped spring keeper. The flask rides in a sling on the back. */
export function bottleArt():Actor {
  const r=new Rig('bottle',.575)
  const blue=0x20578a, deep=0x152e55, aqua=0x38cebf, coral=0xf34447, milk=0xfff7dd
  r.feet(.183,.474,blue,deep,.108)
  // One continuous slope from the low haunches to a forward-leaning face.
  r.lathe([[.166,.01],[.199,.324,.319],[.312,.482,.424],[.565,.56,.501],
    [.781,.523,.482],[1.047,.433,.424,.012],[1.29,.347,.349,.052],
    [1.524,.316,.309,.078],[1.694,.24,.241,.073],[1.782,.097,.108,.063],
    [1.798,.001,.001,.058]],wash(0xed8d34,0xffdf70,.21,1.072),28)
  r.oval([0,.611,.37],[.394,.386,.171],wash(ivory,milk,.229,.48),[-.106,0,0],20)

  // Layered cowl and sling. Offset the reservoir to clear the gear hook.
  r.oval([0,1.041,.008],[.482,.114,.474],blue,undefined,22)
  r.oval([0,1.104,.018],[.45,.086,.445],aqua,undefined,22)
  r.oval([.166,.785,-.423],[.304,.319,.159],deep,[0,0,-.183],16)
  const flask=r.joint('flask',[.199,1.014,-.422])
  r.lathe([[.536,.016,.015,-.526,.199],[.583,.178,.126,-.526,.199],
    [.766,.233,.171,-.526,.199],[.959,.171,.129,-.526,.199],
    [1.026,.098,.089,-.526,.199],[1.145,.1,.09,-.526,.199]],
    wash(0x12babe,milk,.691,.279),16)
  r.pillar([.199,1.122,-.526],.132,.131,.061,gold,14)
  r.pillar([.199,1.189,-.526],.083,.097,.091,leather,12)
  r.oval([.199,.762,-.696],[.124,.121,.032],blue)
  r.rock([.199,.756,-.724],[.061,.095,.025],milk)
  r.motion(({t,step,run,air,action})=>{
    flask.rotation.z=.156+.065*sin(3*t)+.236*run*cos(step)+.217*air
    flask.scale.setScalar(1+.146*action)
  })
  r.at(r.body)
  r.eyes(.147,1.439,.361,.085,blue,-.12,1.29)
  for(const s of sides) {
    r.oval([s*.14,1.581,.342],[.064,.018,.02],deep,[0,s*.47,-s*.32],10)
    r.oval([s*.235,1.329,.303],[.056,.031,.018],0xf58451,[0,s*.732,0],10)
  }
  r.oval([0,1.283,.404],[.119,.074,.048],milk)
  r.mouth(1.281,.451,.046,deep)
  const curl=r.joint('crest',[0,1.754,.05])
  r.lathe([[1.74,.048,.047,.058],[1.8,.091,.093,.048],[1.909,.088,.079,-.03],
    [1.948,.061,.064,-.149],[1.91,.004,.004,-.239]],aqua,14)
  r.motion(({t,step,run,talk})=>{curl.rotation.x=.19*cos(3*t)+.38*run*cos(2*step)+.27*talk})

  const heart=r.joint('pulse',[0,.974,.514])
  for(const s of sides) r.oval([s*.063,.986,.514],[.096,.154,.062],coral,[0,0,-s*.616])
  r.oval([-.074,1.054,.561],[.039,.022,.014],milk,[0,0,.387],8)
  r.motion(({t,charge,action})=>{
    heart.scale.setScalar(1+.13*Math.max(0,sin(t*5))+.21*charge+.41*action)
  })
  for(const s of sides) {
    r.at(r.body)
    // Fold the flippers along the flanks between casts. Fan out from the
    // shoulders so both palms and the healing drops read from behind.
    const arm=r.joint('arm.'+s,[s*.398,1.018,.035])
    r.oval([s*.501,.836,.068],[.118,.232,.155],blue,[-.19,0,s*.41],14)
    r.oval([s*.509,.894,.102],[.106,.148,.146],aqua,[-.19,0,s*.41])
    const elbow=r.joint('elbow.'+s,[s*.55,.717,.103],arm)
    r.oval([s*.557,.633,.133],[.107,.196,.135],blue,[-.246,0,0])
    const hand=r.joint('hand.'+s,[s*.551,.521,.181],elbow)
    r.oval([s*.551,.521,.181],[.113,.135,.117],aqua,[-.34,0,0])
    r.oval([s*.559,.563,.271],[.059,.066,.049],milk,undefined,10)
    const drop=r.joint('dew.'+s,[s*.551,.499,.183],hand)
    r.oval([s*.551,.301,.183],[.086,.101,.086],milk,undefined,10)
    r.beam([s*.551,.268,.183],[s*.551,.123,.183],.079,aqua,.005,10)
    r.motion(({t,run,step,air,glide,action,talk,charge})=>{
      arm.rotation.z=s*(.023+.045*sin(t*3)+.27*talk+.29*air+.87*glide+1.45*action)
      arm.rotation.x=.34*run*s*cos(step)-.22*charge-.186*talk
      elbow.rotation.x=-.13-.36*talk-.44*charge
      hand.rotation.z=s*(.78*action+.44*charge)
      drop.scale.setScalar(.001+action*(.98+.15*sin(t*9+s)))
    })
  }
  return r.finish(.5)
}
