import { smooth } from '../../engine/math.ts'
import type { Actor } from '../contracts.ts'
import { gold, ink, ivory, Rig, sides, wash } from './rig.ts'

const { PI, abs, sin, cos } = Math

/** A soft racing bean. A single curved tread follows the back and crown,
 * leaving the front clear. The chevrons travel with the rig's forward roll. */
export function beanArt():Actor {
  const r = new Rig('bean',.521)
  const petrol=0x133950, aqua=0x2ac8b8, orange=0xff7431, lemon=0xffeb73
  r.feet(.274,.421,gold,petrol,.146,0,'roller')
  r.oval([0,.91,0],[.703,.709,.674],wash(0xeb882c,lemon,.28,1.12),undefined,32)

  // Open strip on the ellipsoid, with a rounded lip and V-shaped inlays.
  const cols=12, rows=32, offset=r.positions.length/3
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=1-2*i/cols, edge=abs(u)
    const a=-1.03+3.07*j/rows-.16*edge
    const b=u*(.32+.034*cos(a*2))
    const lift=edge===1||!j||j===rows?-.014:.028
    const arrow=j===9||j===10||j===15||j===16||j===26||j===27
    const paint=edge>.8?orange:arrow?ivory:edge>.55?aqua:petrol
    r.vertex((.703+lift)*sin(b),.91+(.709+lift)*sin(a)*cos(b),-(.674+lift)*cos(a)*cos(b),paint)
    const k=offset+j*(cols+1)+i
    if(i&&j) r.quad(k-cols-2,k-cols-1,k,k-1)
  }

  for(const s of sides) {
    r.at(r.body)
    // Cream swept cheek patches and forward-leaning brows.
    r.oval([s*.254,1.089,.589],[.232,.206,.069],ivory,[-.27,s*.38,s*.37],18)
    r.oval([s*.268,1.306,.486],[.09,.023,.035],petrol,[-.51,s*.48,s*.22])
    r.oval([s*.355,.927,.574],[.085,.038,.023],orange,[0,s*.52,.18*s])
    const hand=r.arm(s,[s*.61,.832,.012],[s*.749,.643,.22],.127,gold,petrol)
    r.oval([s*.712,.68,.316],[.075,.081,.062],aqua)
    const wheel=r.joint('hub.'+s,[s*.806,.665,.19],hand)
    r.oval([s*.806,.665,.19],[.126,.216,.216],petrol,undefined,16)
    r.ring([s*.887,.665,.19],.157,.033,orange,[0,PI/2,0],16)
    r.oval([s*.925,.665,.19],[.03,.069,.069],lemon)
    for(let i=0;i<3;i++) {
      const a=2*PI*i/3
      r.beam([s*.916,.665,.19],[s*.91,.665+.141*sin(a),.19+.141*cos(a)],.027,aqua)
    }
    r.motion(({step,run,action,charge})=>{
      wheel.rotation.x=step+2*PI*action-.71*charge
      wheel.scale.setScalar(1+.13*charge)
      hand.rotation.z=s*(.14+.24*run-.36*charge)
    })
  }
  r.eyes(.232,1.123,.647,.136,0x53dab3,.14,1.06)
  r.mouth(.959,.68,.125,petrol)
  for(const s of sides) r.oval([s*.119,.969,.67],[.04,.015,.02],petrol,[0,.18*s,.47*s],8)
  return r.finish(.38)
}

/** A toffee spiral with a spring-loaded snap trap. The furrow climbs the
 * whole way around the body, including the side facing the chase camera. */
export function tricksterArt():Actor {
  const r=new Rig('trickster',.432)
  const plum=0x532449, berry=0x983c5f, lime=0xc4fb4a, mint=0x79e79e
  const caramel=0xea7623, honey=0xffc746, butter=0xffec84
  r.feet(.239,.432,caramel,plum,.129)
  r.oval([0,.394,0],[.614,.154,.54],caramel,undefined,22)
  const glaze=wash(caramel,honey,.34,.57)
  r.rings(41,36,(v,_,a)=>{
    const phase=4*PI*v-a
    const ridge=(.5-.5*cos(phase))**.39
    const radius=.557-.176*v+.131*ridge-.154*(1-v)**12-.095*v**12
    return [radius*sin(a)-.043*v,.325+.829*v,.88*radius*cos(a)]
  },(x,y,_,v,u)=>glaze(x,y).multiplyScalar(1-.32*smooth(.784,1,cos(4*PI*v-2*PI*u))))
  r.lathe([[.925,.235],[1.012,.451,.398,.03],[1.186,.501,.432,.033],
    [1.357,.437,.387,.014],[1.486,.282,.261,-.015,-.052],[1.54,.065,.078,-.03,-.096]],
    wash(0xf69c2e,butter,.966,.48),24,3)
  const curl=r.joint('swirl',[-.051,1.406,0])
  r.lathe([[1.365,.181],[1.45,.32,.268,-.036,-.041],[1.584,.243,.215,-.058,-.069],
    [1.714,.151,.14,-.057,-.01],[1.796,.091,.081,-.025,.138],
    [1.862,.048,.041,.006,.209],[1.933,.003,.003,.028,.19]],
    wash(honey,butter,1.45,.28),18,3)
  r.motion(({t,step,run,action,charge})=>{
    curl.rotation.set(.21*run*sin(step)+.31*charge,0,.12*sin(t*3)+.17*run*cos(step)-.42*action)
  })

  r.at(r.body)
  for(const s of sides) {
    r.oval([s*.207,1.228,.406],[.172,.15,.06],plum,[-.12,s*.41,s*.24],16)
    r.oval([s*.21,1.391+s*.019,.345],[.117,.03,.035],plum,[-.45,s*.43,s*.32])
  }
  r.eyes(.201,1.222,.452,.121,mint,.21,.96)
  const grin=r.joint('mouth',[0,1.071,.455])
  r.oval([0,1.071,.455],[.137,.039,.03],plum,[0,0,.127])
  r.pillar([.066,1.057,.482],.009,.036,.075,ivory,7,[0,0,.13])
  r.motion(({talk,action})=>{grin.scale.y=1+talk+.39*action})

  // A bright droplet seal on the refill pouch echoes the trap's vapour.
  r.at(r.body)
  r.oval([.075,.712,-.477],[.258,.259,.128],plum,undefined,16)
  r.ring([.075,.712,-.57],.193,.026,berry)
  r.lathe([[.586,.006,.004,-.599,.075],[.657,.092,.042,-.6,.075],
    [.728,.078,.038,-.6,.078],[.856,.005,.003,-.59,.106]],lime,12)
  for(const s of sides) {
    const hand=r.arm(s,[s*.492,.897,.083],[s*.666,.55,.252],.115,berry,plum)
    r.oval([s*.61,.579,.318],[.062,.082,.061],plum)
    if(s<0) continue
    r.oval([.677,.582,.389],[.223,.112,.198],plum,undefined,16)
    r.oval([.677,.663,.389],[.195,.038,.174],lime)
    const jaw=r.joint('snap',[.677,.696,.242],hand)
    r.oval([.677,.732,.389],[.218,.086,.193],berry,undefined,16)
    r.oval([.677,.776,.389],[.135,.064,.119],lime)
    for(const side of sides) r.pillar([.677+side*.095,.668,.517],.006,.042,.116,ivory,6)
    const vapor=r.joint('fumes',[.677,.829,.389],jaw)
    for(let i=0;i<3;i++) {
      const size=.069-i*.012
      r.oval([.695+.063*sin(4*i),.92+i*.13,.39],[size,size,size],i===1?mint:lime,undefined,10)
    }
    r.motion(({t,action,charge})=>{
      jaw.rotation.x=-.31-.13*sin(4*t)-.61*charge+.27*action
      vapor.scale.y=.85+.21*sin(5*t)+action*.62
      vapor.rotation.set(-jaw.rotation.x,0,.29*sin(3*t))
    })
  }
  return r.finish(.43)
}

/** A barrier weaver in folded milk skin. The pleated hood wraps behind
 * the face and the two palm guards unfurl into convex membranes. */
export function veilArt():Actor {
  const r=new Rig('veil',.525,1.254)
  const deep=0x164160, jade=0x13af9c, foam=0x9cfff0, coral=0xff8057
  const cream=0xfff8da, biscuit=0xf2b260
  r.feet(.207,.551,jade,deep,.132)
  r.oval([0,1.082,0],[.292,.283,.26],ivory,undefined,16)

  const skirt=r.joint('sweep',[0,1.198,0],r.body)
  const satin=wash(deep,jade,.29,.72)
  r.rings(14,40,(v,_,a)=>{
    const flute=cos(8*a)
    const radius=.279+(.239+.054*flute)*(1-v)**2
    return [radius*sin(a),.331+.875*v+(.048*flute+.053*cos(a))*(1-v),radius*cos(a)-.045*(1-v)]
  },(x,y,_,v)=>v<.06?gold:v<.13?foam:satin(x,y))

  // Lift the front fold to clear the hands. Its reverse falls into a
  // longer point over the skirt, so the layers also separate from behind.
  const mantle=r.joint('mantle',[0,1.205,0],r.body)
  const lining=wash(biscuit,cream,.55,.51)
  r.rings(14,48,(v,_,a)=>{
    const fold=cos(6*a)
    const hem=.837+.193*cos(a)-.083*fold
    const radius=.37+(.189+.051*fold)*(1-v)**2
    return [radius*sin(a),hem+(1.259-hem)*v,radius*cos(a)-.042*(1-v)]
  },(x,y,_,v)=>v<.05?coral:v<.13?gold:lining(x,y))
  r.motion(({t,step,run,air,action,charge})=>{
    skirt.rotation.set(.12*run+.18*air,.18*sin(t*2)+.23*run*sin(step)+.84*action,0)
    mantle.rotation.set(.12*run,.104*sin(2*t-.74)-.31*action,.073*run*sin(step))
    const flare=1+.18*action+.09*air-.07*charge
    mantle.scale.set(flare,1-.14*action,flare)
  })
  r.at(r.body)
  r.oval([0,1.219,.01],[.464,.116,.429],deep,undefined,20)
  r.oval([0,1.256,.01],[.459,.088,.439],jade,undefined,20)
  for(const s of sides) {
    r.rock([0,1.189,s*.437],[.104,.157,.055],gold)
    r.rock([0,1.194,s*.482],[.064,.095,.038],foam)
  }

  r.at(r.head)
  // Rolled inner edge, warm underside and a continuous fluted back.
  const folds=[
    [.25,.197,.245],[.34,.291,.334],[.404,.349,.358],[.47,.406,.309],
    [.526,.459,.182],[.563,.481,.018],[.517,.445,-.211],
    [.399,.364,-.36],[.226,.215,-.437],[.002,.002,-.465],
  ]
  r.rings(folds.length-1,48,(v,_,a)=>{
    const [w,h,z]=folds[Math.round(v*(folds.length-1))]
    const crease=.5+.5*cos(10*a)
    const edge=1+.071*crease
    return [w*sin(a)*edge,1.629+h*cos(a)*edge-.09*w*cos(2*a),z+.064*w*crease]
  },(_,__,___,v,u)=>v<.15?biscuit:v<.27?ivory:cos(20*PI*u)<-.7?0xffda94:cream)
  r.oval([0,1.594,.212],[.393,.342,.212],wash(0xffa151,0xffde83,1.32,.46),undefined,24)
  r.eyes(.158,1.633,.408,.108,0x2c807e,-.105,1.16)
  r.mouth(1.476,.418,.075,deep)
  for(const s of sides) {
    r.oval([s*.247,1.51,.372],[.071,.037,.019],coral,[.13,s*.42,0])
    r.oval([s*.138,1.793,.375],[.069,.018,.024],deep,[-.32,s*.26,s*-.16])
  }
  r.rock([0,1.947,.343],[.086,.121,.053],gold)
  r.rock([0,1.948,.38],[.051,.079,.04],jade)

  for(const s of sides) {
    const hand=r.arm(s,[s*.405,1.193,.033],[s*.65,.802,.23],.114,ivory,deep)
    r.oval([s*.613,.902,.182],[.126,.082,.126],jade,[-.5,0,s*.54])
    const x=s*.746, y=.838, z=.358
    const guard=r.joint('barrier.'+s,[x,y,z],hand)
    r.ring([x,y,z],.211,.032,gold,[0,0,0],20)
    // The reverse face stays visible when viewed from behind the party.
    r.rings(10,20,(v,_,a)=>{
      const radius=.207*sin(PI*v)
      return [x+radius*sin(a),y+radius*cos(a),z+.081*cos(PI*v)]
    },(_,__,___,v)=>v>.5?deep:v>.36?jade:v>.27?foam:0x37bbb9)
    r.rock([x,y,z+.08],[.057,.098,.032],ivory)
    r.motion(({t,run,glide,charge,action})=>{
      guard.rotation.set(-.15-.21*action,s*(.68+.22*run-.58*action),.11*sin(3*t+s))
      const spread=1+.5*action+.23*glide-.19*charge
      guard.scale.set(spread,spread,1+.41*charge)
    })
  }
  return r.finish(.46)
}
